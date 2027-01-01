"""Commercial travel booking, package discovery, checkout, payment, profile, and SaaS admin APIs."""
import json
import os
import re
import secrets
from collections import defaultdict
from datetime import date, datetime, timedelta
from functools import wraps

from flask import (Blueprint, current_app, jsonify, request,
                   send_from_directory)
from flask_login import current_user, login_required
from sqlalchemy import func
from werkzeug.utils import secure_filename

from models import (Booking, PackageDate, PackageItineraryDay, PackageReview,
                    Payment, PromoCode, TravelAsset, TravelPackage, User, db)

booking_bp = Blueprint("booking_api", __name__)

ALLOWED_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
DESTINATION_IMAGES = {
    "Kuala Lumpur": "/img/region/kl.jpg",
    "Penang": "/img/region/penang.jpg",
    "Melaka": "/img/region/melaka.jpg",
    "Langkawi": "/img/region/langkawi.jpg",
    "Kota Kinabalu": "/img/region/kk.jpg",
}


def admin_required(view):
    @wraps(view)
    @login_required
    def wrapper(*args, **kwargs):
        if not current_user.is_admin:
            return jsonify({"error": "Administrator access required."}), 403
        return view(*args, **kwargs)
    return wrapper


def _safe_json_list(raw):
    if not raw:
        return []
    try:
        val = json.loads(raw)
        return val if isinstance(val, list) else []
    except (ValueError, TypeError):
        return []


def _slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")
    return s or f"package-{secrets.token_hex(3)}"


def _package_rating_stats(pkg: TravelPackage):
    reviews = pkg.reviews or []
    if not reviews:
        return None, 0
    avg = sum(r.rating for r in reviews) / len(reviews)
    return round(avg, 1), len(reviews)


def _serialize_date(d: PackageDate):
    return {
        "id": d.id,
        "start_date": d.start_date.isoformat(),
        "end_date": d.end_date.isoformat(),
        "available_slots": d.available_slots,
        "booked_slots": d.booked_slots,
        "remaining_slots": d.remaining_slots,
        "price_override": d.price_override,
        "is_active": d.is_active,
    }


def _serialize_itinerary_day(day: PackageItineraryDay):
    return {
        "id": day.id,
        "day_number": day.day_number,
        "title": day.title,
        "summary": day.summary or "",
        "image_url": day.image_url or "",
        "meals": day.meals or "",
        "transport": day.transport or "",
        "activities": _safe_json_list(day.activities_json),
        "optional_activities": _safe_json_list(day.optional_activities_json),
    }


def _serialize_review(r: PackageReview):
    return {
        "id": r.id,
        "package_id": r.package_id,
        "package_title": r.package.title if r.package else "",
        "package_slug": r.package.slug if r.package else "",
        "user_name": r.user.name if r.user else "Verified Traveller",
        "user_avatar": r.user.avatar_url if r.user else "",
        "rating": r.rating,
        "title": r.title or "",
        "comment": r.comment,
        "verified_booking": r.booking_id is not None,
        "created_at": r.created_at.strftime("%d %b %Y") if r.created_at else "",
    }


def _serialize_package_card(pkg: TravelPackage):
    avg_rating, review_count = _package_rating_stats(pkg)
    today = date.today()
    upcoming_dates = [
        d for d in (pkg.dates or [])
        if d.is_active and d.start_date >= today and d.remaining_slots > 0
    ]
    next_date = upcoming_dates[0].start_date.isoformat() if upcoming_dates else None
    has_promo = pkg.promo_price is not None and 0 < pkg.promo_price < pkg.price_per_person
    discount_pct = (
        round((1 - pkg.promo_price / pkg.price_per_person) * 100)
        if has_promo else 0
    )
    return {
        "id": pkg.id,
        "slug": pkg.slug,
        "title": pkg.title,
        "subtitle": pkg.subtitle or "",
        "destination": pkg.destination,
        "category": pkg.category,
        "duration_days": pkg.duration_days,
        "duration_nights": pkg.duration_nights,
        "price_per_person": pkg.price_per_person,
        "promo_price": pkg.promo_price if has_promo else None,
        "effective_price": pkg.effective_price,
        "discount_pct": discount_pct,
        "capacity": pkg.capacity,
        "hero_image": pkg.hero_image or "/img/bg.jpg",
        "highlights": _safe_json_list(pkg.highlights_json)[:3],
        "is_published": pkg.is_published,
        "is_featured": pkg.is_featured,
        "is_recommended": pkg.is_recommended,
        "avg_rating": avg_rating,
        "review_count": review_count,
        "next_available_date": next_date,
        "available_dates_count": len(upcoming_dates),
        "bookings_count": len([b for b in (pkg.bookings or []) if b.status != "cancelled"]),
    }


def _serialize_package_detail(pkg: TravelPackage, include_past_dates=False):
    base = _serialize_package_card(pkg)
    today = date.today()
    dates = pkg.dates or []
    if not include_past_dates:
        dates = [d for d in dates if d.is_active and d.start_date >= today]
    base.update({
        "gallery": _safe_json_list(pkg.gallery_json) or [pkg.hero_image or "/img/bg.jpg"],
        "description": pkg.description or "",
        "highlights": _safe_json_list(pkg.highlights_json),
        "inclusions": _safe_json_list(pkg.inclusions_json),
        "exclusions": _safe_json_list(pkg.exclusions_json),
        "accommodation_details": pkg.accommodation_details or "",
        "transportation_details": pkg.transportation_details or "",
        "important_info": pkg.important_info or "",
        "dates": [_serialize_date(d) for d in dates],
        "itinerary_days": [_serialize_itinerary_day(day) for day in (pkg.itinerary_days or [])],
        "reviews": [_serialize_review(r) for r in (pkg.reviews or [])],
    })
    return base


def _serialize_payment(p: Payment):
    return {
        "id": p.id,
        "transaction_ref": p.transaction_ref,
        "booking_id": p.booking_id,
        "booking_reference": p.booking.reference if p.booking else "",
        "package_title": p.booking.package.title if (p.booking and p.booking.package) else "",
        "amount": round(p.amount, 2),
        "currency": p.currency,
        "payment_method": p.payment_method,
        "payment_mode": p.payment_mode,
        "provider": p.provider,
        "status": p.status,
        "paid_at": p.paid_at.strftime("%d %b %Y, %H:%M") if p.paid_at else None,
        "created_at": p.created_at.strftime("%d %b %Y, %H:%M") if p.created_at else "",
    }


def _serialize_booking(b: Booking):
    latest_payment = b.payments[0] if b.payments else None
    return {
        "id": b.id,
        "reference": b.reference,
        "user_id": b.user_id,
        "package_id": b.package_id,
        "package_slug": b.package.slug if b.package else "",
        "package_title": b.package.title if b.package else "",
        "package_destination": b.package.destination if b.package else "",
        "package_image": b.package.hero_image if b.package else "/img/bg.jpg",
        "duration_days": b.package.duration_days if b.package else 1,
        "duration_nights": b.package.duration_nights if b.package else 0,
        "package_date_id": b.package_date_id,
        "travel_date": b.travel_date.isoformat() if b.travel_date else "",
        "travel_date_display": b.travel_date.strftime("%d %b %Y") if b.travel_date else "",
        "travellers": b.travellers,
        "customer_name": b.customer_name,
        "customer_email": b.customer_email,
        "customer_phone": b.customer_phone or "",
        "special_requests": b.special_requests or "",
        "optional_addons": _safe_json_list(b.optional_addons_json),
        "promo_code": b.promo_code or "",
        "unit_price": round(b.unit_price, 2),
        "subtotal": round(b.subtotal, 2),
        "addons_total": round(b.addons_total or 0, 2),
        "discount_amount": round(b.discount_amount or 0, 2),
        "tax_amount": round(b.tax_amount or 0, 2),
        "total_amount": round(b.total_amount, 2),
        "status": b.status,
        "cancellation_reason": b.cancellation_reason or "",
        "payment_status": latest_payment.status if latest_payment else "unpaid",
        "payment_mode": latest_payment.payment_mode if latest_payment else current_app.config.get("PAYMENT_MODE", "test"),
        "latest_payment": _serialize_payment(latest_payment) if latest_payment else None,
        "payments": [_serialize_payment(p) for p in (b.payments or [])],
        "created_at": b.created_at.strftime("%d %b %Y, %H:%M") if b.created_at else "",
    }


def _compute_quote(pkg: TravelPackage, travellers: int, pkg_date: PackageDate = None,
                   selected_addon_titles=None, promo_code_str: str = ""):
    """Server-side authoritative price calculation."""
    travellers = max(1, min(int(travellers), pkg.capacity or 20))
    unit_price = (
        pkg_date.price_override
        if (pkg_date and pkg_date.price_override and pkg_date.price_override > 0)
        else pkg.effective_price
    )
    subtotal = round(unit_price * travellers, 2)

    # Validate optional add-ons strictly against package itinerary definitions
    valid_addons_map = {}
    for day in pkg.itinerary_days or []:
        for opt in _safe_json_list(day.optional_activities_json):
            title = (opt.get("title") or "").strip()
            price = float(opt.get("price") or 0)
            if title and price >= 0:
                valid_addons_map[title] = {"title": title, "price": price}

    matched_addons = []
    addons_total = 0.0
    for item in (selected_addon_titles or []):
        title = item.get("title") if isinstance(item, dict) else str(item)
        if title in valid_addons_map:
            addon = valid_addons_map[title]
            matched_addons.append(addon)
            addons_total += addon["price"] * travellers
    addons_total = round(addons_total, 2)

    pre_discount = round(subtotal + addons_total, 2)
    discount_amount = 0.0
    promo_applied = None
    promo_message = ""
    code_clean = (promo_code_str or "").strip().upper()
    if code_clean:
        promo = PromoCode.query.filter_by(code=code_clean, is_active=True).first()
        today = date.today()
        if not promo:
            promo_message = "Promo code not found or inactive."
        elif promo.valid_from and today < promo.valid_from:
            promo_message = "This promo code is not active yet."
        elif promo.valid_until and today > promo.valid_until:
            promo_message = "This promo code has expired."
        elif pre_discount < (promo.min_spend or 0):
            promo_message = f"Minimum spend of RM {promo.min_spend:.0f} required for {promo.code}."
        else:
            if promo.discount_type == "percent":
                disc = pre_discount * (promo.discount_value / 100.0)
                if promo.max_discount:
                    disc = min(disc, promo.max_discount)
            else:
                disc = promo.discount_value
            discount_amount = round(min(pre_discount, max(0.0, disc)), 2)
            promo_applied = promo.code
            promo_message = f"Applied {promo.code}: saved RM {discount_amount:,.2f}."

    tax_rate = float(current_app.config.get("TAX_RATE", 0.06))
    taxable = max(0.0, pre_discount - discount_amount)
    tax_amount = round(taxable * tax_rate, 2)
    total_amount = round(taxable + tax_amount, 2)

    return {
        "unit_price": round(unit_price, 2),
        "travellers": travellers,
        "subtotal": subtotal,
        "addons": matched_addons,
        "addons_total": addons_total,
        "discount_amount": discount_amount,
        "promo_code": promo_applied or "",
        "promo_valid": promo_applied is not None,
        "promo_message": promo_message,
        "tax_rate": tax_rate,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
    }


def _payment_config():
    mode = current_app.config.get("PAYMENT_MODE", "test")
    provider = current_app.config.get("PAYMENT_PROVIDER", "packmy_sandbox")
    return {
        "mode": mode,
        "provider": provider,
        "currency": "MYR",
        "methods": [
            {"id": "fpx", "label": "FPX Online Banking", "description": "Instant bank transfer via Malaysian banks"},
            {"id": "card", "label": "Credit / Debit Card", "description": "Visa, Mastercard, or American Express"},
            {"id": "ewallet", "label": "Malaysian E-Wallet", "description": "Touch 'n Go eWallet, GrabPay, or Boost"},
        ],
    }


# ------------------------------------------------------------------ uploads
@booking_bp.route("/uploads/<path:filename>", methods=["GET"])
def serve_upload(filename):
    upload_dir = current_app.config["UPLOAD_FOLDER"]
    return send_from_directory(upload_dir, filename)


def _save_uploaded_image(file_storage, prefix="img"):
    if not file_storage or not file_storage.filename:
        raise ValueError("No image file provided.")
    orig = secure_filename(file_storage.filename)
    _, ext = os.path.splitext(orig.lower())
    if ext not in ALLOWED_IMAGE_EXTS:
        raise ValueError("Unsupported file format. Please upload PNG, JPG, WEBP, or GIF.")
    os.makedirs(current_app.config["UPLOAD_FOLDER"], exist_ok=True)
    fname = f"{prefix}_{secrets.token_hex(8)}{ext}"
    file_storage.save(os.path.join(current_app.config["UPLOAD_FOLDER"], fname))
    return f"/api/uploads/{fname}"


# ------------------------------------------------------- public storefront
@booking_bp.route("/storefront", methods=["GET"])
def api_storefront():
    published = TravelPackage.query.filter_by(is_published=True).order_by(
        TravelPackage.is_featured.desc(), TravelPackage.created_at.desc()
    ).all()

    featured = [_serialize_package_card(p) for p in published if p.is_featured][:6]
    if not featured:
        featured = [_serialize_package_card(p) for p in published[:4]]

    recommended = [_serialize_package_card(p) for p in published if p.is_recommended][:6]
    promo_packages = [
        _serialize_package_card(p) for p in published
        if p.promo_price is not None and 0 < p.promo_price < p.price_per_person
    ][:6]

    dest_map = defaultdict(list)
    for p in published:
        dest_map[p.destination].append(p)

    destinations = []
    for dest_name, pkgs in dest_map.items():
        min_price = min(p.effective_price for p in pkgs)
        destinations.append({
            "name": dest_name,
            "package_count": len(pkgs),
            "min_price": round(min_price, 2),
            "image": DESTINATION_IMAGES.get(dest_name, pkgs[0].hero_image or "/img/bg.jpg"),
        })
    destinations.sort(key=lambda d: (d["name"] in DESTINATION_IMAGES, d["package_count"]), reverse=True)
    destinations = destinations[:10]

    today = date.today()
    active_promos = PromoCode.query.filter_by(is_active=True).all()
    promos_out = []
    for pr in active_promos:
        if pr.valid_until and today > pr.valid_until:
            continue
        promos_out.append({
            "code": pr.code,
            "description": pr.description,
            "discount_type": pr.discount_type,
            "discount_value": pr.discount_value,
            "min_spend": pr.min_spend,
            "valid_until": pr.valid_until.strftime("%d %b %Y") if pr.valid_until else None,
        })

    recent_reviews = PackageReview.query.order_by(PackageReview.created_at.desc()).limit(6).all()

    return jsonify({
        "featured_packages": featured,
        "recommended_packages": recommended,
        "promo_packages": promo_packages,
        "destinations": destinations,
        "active_promos": promos_out,
        "recent_reviews": [_serialize_review(r) for r in recent_reviews],
        "stats": {
            "total_packages": len(published),
            "total_destinations": len(destinations),
            "total_attractions": TravelAsset.query.filter_by(is_active=True).count(),
            "total_bookings": Booking.query.filter(Booking.status != "cancelled").count(),
        },
    })


@booking_bp.route("/packages", methods=["GET"])
def api_packages_list():
    q = (request.args.get("q") or "").strip().lower()
    destination = (request.args.get("destination") or "").strip()
    category = (request.args.get("category") or "").strip()
    sort = (request.args.get("sort") or "featured").strip()
    promo_only = request.args.get("promo_only") == "1"
    days_filter = request.args.get("days")
    min_price = request.args.get("min_price")
    max_price = request.args.get("max_price")

    all_published = TravelPackage.query.filter_by(is_published=True).all()
    destinations = sorted({p.destination for p in all_published if p.destination})
    categories = sorted({p.category for p in all_published if p.category})

    filtered = []
    for p in all_published:
        if destination and p.destination.lower() != destination.lower():
            continue
        if category and p.category.lower() != category.lower():
            continue
        if promo_only and not (p.promo_price is not None and 0 < p.promo_price < p.price_per_person):
            continue
        if days_filter:
            try:
                d_val = int(days_filter)
                if d_val == 5:
                    if p.duration_days < 5:
                        continue
                elif p.duration_days != d_val:
                    continue
            except ValueError:
                pass
        if min_price:
            try:
                if p.effective_price < float(min_price):
                    continue
            except ValueError:
                pass
        if max_price:
            try:
                if p.effective_price > float(max_price):
                    continue
            except ValueError:
                pass
        if q:
            haystack = f"{p.title} {p.subtitle} {p.destination} {p.category} {p.description}".lower()
            if q not in haystack:
                continue
        filtered.append(_serialize_package_card(p))

    if sort == "price_asc":
        filtered.sort(key=lambda x: x["effective_price"])
    elif sort == "price_desc":
        filtered.sort(key=lambda x: x["effective_price"], reverse=True)
    elif sort == "duration_asc":
        filtered.sort(key=lambda x: x["duration_days"])
    elif sort == "rating":
        filtered.sort(key=lambda x: (x["avg_rating"] or 0, x["review_count"]), reverse=True)
    else:
        filtered.sort(key=lambda x: (x["is_featured"], x["bookings_count"], x["id"]), reverse=True)

    return jsonify({
        "packages": filtered,
        "total": len(filtered),
        "destinations": destinations,
        "categories": categories,
    })


@booking_bp.route("/packages/<slug_or_id>", methods=["GET"])
def api_package_detail(slug_or_id):
    pkg = None
    if slug_or_id.isdigit():
        pkg = db.session.get(TravelPackage, int(slug_or_id))
    if not pkg:
        pkg = TravelPackage.query.filter_by(slug=slug_or_id).first()
    if not pkg or (not pkg.is_published and not (current_user.is_authenticated and current_user.is_admin)):
        return jsonify({"error": "Travel package not found."}), 404

    related_q = TravelPackage.query.filter(
        TravelPackage.is_published.is_(True),
        TravelPackage.id != pkg.id,
    ).all()
    related_q.sort(
        key=lambda x: (x.destination == pkg.destination, x.category == pkg.category, x.is_featured),
        reverse=True,
    )

    can_review = False
    if current_user.is_authenticated:
        has_booking = Booking.query.filter(
            Booking.user_id == current_user.id,
            Booking.package_id == pkg.id,
            Booking.status.in_(["confirmed", "completed"]),
        ).first()
        already_reviewed = PackageReview.query.filter_by(
            user_id=current_user.id, package_id=pkg.id
        ).first()
        can_review = bool(has_booking and not already_reviewed)

    return jsonify({
        "package": _serialize_package_detail(pkg),
        "related_packages": [_serialize_package_card(p) for p in related_q[:3]],
        "can_review": can_review,
        "payment_config": _payment_config(),
    })


@booking_bp.route("/checkout/quote", methods=["POST"])
def api_checkout_quote():
    """Public server-side price quote endpoint for guest and logged-in users."""
    data = request.get_json(silent=True) or {}
    pkg_id = data.get("package_id")
    pkg = db.session.get(TravelPackage, int(pkg_id)) if pkg_id else None
    if not pkg or not pkg.is_published:
        return jsonify({"error": "Selected travel package is unavailable."}), 404

    pkg_date = None
    if data.get("package_date_id"):
        pkg_date = PackageDate.query.filter_by(
            id=int(data["package_date_id"]), package_id=pkg.id, is_active=True
        ).first()

    try:
        travellers = int(data.get("travellers") or 1)
    except (ValueError, TypeError):
        travellers = 1

    if pkg_date and travellers > pkg_date.remaining_slots:
        return jsonify({
            "error": f"Only {pkg_date.remaining_slots} slot(s) remaining for the selected departure date."
        }), 400

    quote = _compute_quote(
        pkg,
        travellers=travellers,
        pkg_date=pkg_date,
        selected_addon_titles=data.get("optional_addons") or [],
        promo_code_str=data.get("promo_code") or "",
    )
    return jsonify({
        "quote": quote,
        "package": _serialize_package_card(pkg),
        "payment_config": _payment_config(),
    })


# ------------------------------------------- authenticated bookings & pay
@booking_bp.route("/bookings", methods=["GET", "POST"])
@login_required
def api_bookings():
    if request.method == "GET":
        bookings = Booking.query.filter_by(user_id=current_user.id).order_by(
            Booking.created_at.desc()
        ).all()
        payments = Payment.query.filter_by(user_id=current_user.id).order_by(
            Payment.created_at.desc()
        ).all()
        return jsonify({
            "bookings": [_serialize_booking(b) for b in bookings],
            "payments": [_serialize_payment(p) for p in payments],
        })

    # POST: Create booking with server-side validation and idempotency protection
    data = request.get_json(silent=True) or {}
    idempotency_key = (data.get("idempotency_key") or "").strip() or None
    if idempotency_key:
        existing = Booking.query.filter_by(
            idempotency_key=idempotency_key, user_id=current_user.id
        ).first()
        if existing:
            return jsonify({
                "booking": _serialize_booking(existing),
                "message": "Existing pending booking retrieved.",
                "idempotent": True,
            }), 200

    pkg_id = data.get("package_id")
    pkg = db.session.get(TravelPackage, int(pkg_id)) if pkg_id else None
    if not pkg or not pkg.is_published:
        return jsonify({"error": "Selected travel package is not available for booking."}), 404

    customer_name = (data.get("customer_name") or current_user.name or "").strip()
    customer_email = (data.get("customer_email") or current_user.email or "").strip().lower()
    customer_phone = (data.get("customer_phone") or current_user.phone or "").strip()
    special_requests = (data.get("special_requests") or "").strip()

    if not customer_name or not customer_email:
        return jsonify({"error": "Customer full name and email are required."}), 400

    try:
        travellers = int(data.get("travellers") or 1)
        if travellers < 1 or travellers > (pkg.capacity or 20):
            raise ValueError("Invalid traveller count.")
    except (ValueError, TypeError):
        return jsonify({"error": f"Travellers must be between 1 and {pkg.capacity or 20}."}), 400

    pkg_date = None
    travel_date = None
    if data.get("package_date_id"):
        pkg_date = PackageDate.query.filter_by(
            id=int(data["package_date_id"]), package_id=pkg.id, is_active=True
        ).first()
        if not pkg_date:
            return jsonify({"error": "Selected departure date is no longer available."}), 400
        if pkg_date.remaining_slots < travellers:
            return jsonify({
                "error": f"Only {pkg_date.remaining_slots} seat(s) left for this departure date."
            }), 400
        travel_date = pkg_date.start_date
    elif data.get("travel_date"):
        try:
            travel_date = datetime.strptime(data["travel_date"], "%Y-%m-%d").date()
        except ValueError:
            return jsonify({"error": "Invalid travel date format (YYYY-MM-DD required)."}), 400
        if travel_date < date.today():
            return jsonify({"error": "Travel date cannot be in the past."}), 400
    else:
        return jsonify({"error": "Please select a travel date."}), 400

    quote = _compute_quote(
        pkg,
        travellers=travellers,
        pkg_date=pkg_date,
        selected_addon_titles=data.get("optional_addons") or [],
        promo_code_str=data.get("promo_code") or "",
    )

    ref = f"PMY-{datetime.utcnow().strftime('%Y%m%d')}-{secrets.token_hex(3).upper()}"
    booking = Booking(
        reference=ref,
        idempotency_key=idempotency_key,
        user_id=current_user.id,
        package_id=pkg.id,
        package_date_id=pkg_date.id if pkg_date else None,
        travel_date=travel_date,
        travellers=travellers,
        customer_name=customer_name,
        customer_email=customer_email,
        customer_phone=customer_phone,
        special_requests=special_requests,
        optional_addons_json=json.dumps(quote["addons"]),
        promo_code=quote["promo_code"],
        unit_price=quote["unit_price"],
        subtotal=quote["subtotal"],
        addons_total=quote["addons_total"],
        discount_amount=quote["discount_amount"],
        tax_amount=quote["tax_amount"],
        total_amount=quote["total_amount"],
        status="pending_payment",
    )

    if pkg_date:
        pkg_date.booked_slots = (pkg_date.booked_slots or 0) + travellers

    db.session.add(booking)
    db.session.commit()
    return jsonify({
        "booking": _serialize_booking(booking),
        "message": "Booking created. Proceed to payment to confirm your reservation.",
    }), 201


@booking_bp.route("/bookings/<reference>", methods=["GET"])
@login_required
def api_booking_detail(reference):
    b = Booking.query.filter_by(reference=reference).first()
    if not b:
        return jsonify({"error": "Booking not found."}), 404
    if b.user_id != current_user.id and not current_user.is_admin:
        return jsonify({"error": "Forbidden."}), 403
    return jsonify({
        "booking": _serialize_booking(b),
        "payment_config": _payment_config(),
    })


@booking_bp.route("/bookings/<reference>/pay", methods=["POST"])
@login_required
def api_booking_pay(reference):
    """Process booking payment with duplicate-payment protection and explicit test/live mode."""
    b = Booking.query.filter_by(reference=reference).first()
    if not b:
        return jsonify({"error": "Booking not found."}), 404
    if b.user_id != current_user.id and not current_user.is_admin:
        return jsonify({"error": "Forbidden."}), 403
    if b.status == "cancelled":
        return jsonify({"error": "Cancelled bookings cannot be paid."}), 400

    # Prevent duplicate payment if already paid
    existing_success = Payment.query.filter_by(booking_id=b.id, status="succeeded").first()
    if existing_success or b.status in ("confirmed", "completed"):
        return jsonify({
            "booking": _serialize_booking(b),
            "payment": _serialize_payment(existing_success) if existing_success else None,
            "message": "Payment was already completed for this booking.",
            "already_paid": True,
        }), 200

    data = request.get_json(silent=True) or {}
    idempotency_key = (data.get("idempotency_key") or "").strip() or None
    if idempotency_key:
        existing_key = Payment.query.filter_by(idempotency_key=idempotency_key).first()
        if existing_key:
            return jsonify({
                "booking": _serialize_booking(b),
                "payment": _serialize_payment(existing_key),
                "message": "Duplicate payment request prevented.",
                "idempotent": True,
            }), 200

    method = (data.get("payment_method") or "fpx").strip().lower()
    if method not in ("fpx", "card", "ewallet"):
        return jsonify({"error": "Unsupported payment method."}), 400

    mode = current_app.config.get("PAYMENT_MODE", "test")
    provider = current_app.config.get("PAYMENT_PROVIDER", "packmy_sandbox")

    if mode == "live":
        return jsonify({
            "error": (
                "Live payment gateway is enabled, but no external merchant API credentials "
                "are configured on this server. Configure gateway keys or set PAYMENT_MODE=test."
            )
        }), 503

    # Sandbox / Test mode: explicitly supports simulated decline to test error paths honestly
    simulate_outcome = (data.get("simulate_outcome") or "approve").strip().lower()
    txn_ref = f"TXN-TEST-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}-{secrets.token_hex(3).upper()}"

    if simulate_outcome == "decline":
        pay = Payment(
            transaction_ref=txn_ref,
            idempotency_key=idempotency_key,
            booking_id=b.id,
            user_id=b.user_id,
            amount=b.total_amount,
            currency="MYR",
            payment_method=method,
            payment_mode="test",
            provider=provider,
            status="failed",
        )
        db.session.add(pay)
        db.session.commit()
        return jsonify({
            "error": "Test payment was declined by the sandbox gateway. Your booking remains pending payment.",
            "payment": _serialize_payment(pay),
            "booking": _serialize_booking(b),
        }), 402

    pay = Payment(
        transaction_ref=txn_ref,
        idempotency_key=idempotency_key,
        booking_id=b.id,
        user_id=b.user_id,
        amount=b.total_amount,
        currency="MYR",
        payment_method=method,
        payment_mode="test",
        provider=provider,
        status="succeeded",
        paid_at=datetime.utcnow(),
    )
    b.status = "confirmed"
    db.session.add(pay)
    db.session.commit()
    return jsonify({
        "booking": _serialize_booking(b),
        "payment": _serialize_payment(pay),
        "message": "Test payment verified and booking confirmed.",
    }), 200


@booking_bp.route("/bookings/<reference>/cancel", methods=["POST"])
@login_required
def api_booking_cancel(reference):
    b = Booking.query.filter_by(reference=reference).first()
    if not b:
        return jsonify({"error": "Booking not found."}), 404
    if b.user_id != current_user.id and not current_user.is_admin:
        return jsonify({"error": "Forbidden."}), 403
    if b.status == "cancelled":
        return jsonify({"error": "Booking is already cancelled."}), 400
    if b.status == "completed":
        return jsonify({"error": "Completed trips cannot be cancelled."}), 400

    data = request.get_json(silent=True) or {}
    b.status = "cancelled"
    b.cancellation_reason = (data.get("reason") or "Cancelled by customer").strip()[:255]

    if b.package_date:
        b.package_date.booked_slots = max(0, (b.package_date.booked_slots or 0) - b.travellers)

    for pay in b.payments or []:
        if pay.status == "succeeded":
            pay.status = "refunded"

    db.session.commit()
    return jsonify({
        "booking": _serialize_booking(b),
        "message": "Booking has been cancelled.",
    })


@booking_bp.route("/packages/<int:package_id>/reviews", methods=["POST"])
@login_required
def api_create_review(package_id):
    pkg = db.session.get(TravelPackage, package_id)
    if not pkg or not pkg.is_published:
        return jsonify({"error": "Package not found."}), 404

    booking = Booking.query.filter(
        Booking.user_id == current_user.id,
        Booking.package_id == pkg.id,
        Booking.status.in_(["confirmed", "completed"]),
    ).first()
    if not booking:
        return jsonify({"error": "Only customers with a confirmed booking for this package can submit a review."}), 403

    if PackageReview.query.filter_by(user_id=current_user.id, package_id=pkg.id).first():
        return jsonify({"error": "You have already reviewed this package."}), 400

    data = request.get_json(silent=True) or {}
    try:
        rating = int(data.get("rating") or 0)
    except (ValueError, TypeError):
        rating = 0
    comment = (data.get("comment") or "").strip()
    title = (data.get("title") or "").strip()

    if rating < 1 or rating > 5 or len(comment) < 10:
        return jsonify({"error": "Please provide a rating (1–5) and a comment of at least 10 characters."}), 400

    rev = PackageReview(
        package_id=pkg.id,
        user_id=current_user.id,
        booking_id=booking.id,
        rating=rating,
        title=title[:150],
        comment=comment,
    )
    db.session.add(rev)
    db.session.commit()
    return jsonify({"review": _serialize_review(rev), "message": "Thank you for your review."}), 201


# ------------------------------------------------------ profile enhancements
@booking_bp.route("/profile/password", methods=["POST"])
@login_required
def api_change_password():
    data = request.get_json(silent=True) or {}
    current_pw = data.get("current_password") or ""
    new_pw = data.get("new_password") or ""
    confirm_pw = data.get("confirm_password") or ""

    if not current_user.check_password(current_pw):
        return jsonify({"error": "Current password is incorrect."}), 400
    if len(new_pw) < 6:
        return jsonify({"error": "New password must be at least 6 characters."}), 400
    if new_pw != confirm_pw:
        return jsonify({"error": "New passwords do not match."}), 400

    current_user.set_password(new_pw)
    db.session.commit()
    return jsonify({"message": "Password updated successfully."})


@booking_bp.route("/profile/avatar", methods=["POST"])
@login_required
def api_upload_avatar():
    try:
        url = _save_uploaded_image(request.files.get("file"), prefix=f"avatar_{current_user.id}")
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    current_user.avatar_url = url
    db.session.commit()
    return jsonify({"avatar_url": url, "message": "Profile photo updated."})


# --------------------------------------------------------------- admin SaaS
@booking_bp.route("/admin/overview", methods=["GET"])
@admin_required
def api_admin_overview():
    total_revenue = float(
        db.session.query(func.coalesce(func.sum(Payment.amount), 0.0))
        .filter(Payment.status == "succeeded")
        .scalar() or 0.0
    )
    total_bookings = Booking.query.count()
    confirmed_bookings = Booking.query.filter(Booking.status.in_(["confirmed", "completed"])).count()
    pending_bookings = Booking.query.filter_by(status="pending_payment").count()
    cancelled_bookings = Booking.query.filter_by(status="cancelled").count()

    total_users = User.query.filter_by(role="traveller").count()
    active_users = User.query.filter_by(role="traveller", is_active_account=True).count()
    total_packages = TravelPackage.query.count()
    published_packages = TravelPackage.query.filter_by(is_published=True).count()

    pending_payments = Payment.query.filter_by(status="pending").count() + pending_bookings
    successful_payments = Payment.query.filter_by(status="succeeded").count()
    failed_payments = Payment.query.filter_by(status="failed").count()

    # Revenue & bookings by month (last 6 months)
    today = date.today()
    month_keys = []
    for i in range(5, -1, -1):
        m_date = (today.replace(day=1) - timedelta(days=i * 28)).replace(day=1)
        key = m_date.strftime("%Y-%m")
        if key not in month_keys:
            month_keys.append(key)

    rev_by_month = {k: 0.0 for k in month_keys}
    book_by_month = {k: 0 for k in month_keys}
    for p in Payment.query.filter_by(status="succeeded").all():
        dt = p.paid_at or p.created_at
        if dt:
            k = dt.strftime("%Y-%m")
            if k in rev_by_month:
                rev_by_month[k] = round(rev_by_month[k] + p.amount, 2)
    for b in Booking.query.all():
        if b.created_at:
            k = b.created_at.strftime("%Y-%m")
            if k in book_by_month:
                book_by_month[k] += 1

    # Popular packages by real bookings
    pkg_rows = []
    for pkg in TravelPackage.query.all():
        valid_b = [b for b in (pkg.bookings or []) if b.status != "cancelled"]
        rev = sum(
            pay.amount for b in valid_b for pay in (b.payments or []) if pay.status == "succeeded"
        )
        pkg_rows.append({
            "id": pkg.id,
            "slug": pkg.slug,
            "title": pkg.title,
            "destination": pkg.destination,
            "effective_price": pkg.effective_price,
            "is_published": pkg.is_published,
            "bookings_count": len(valid_b),
            "revenue": round(rev, 2),
        })
    pkg_rows.sort(key=lambda x: (x["bookings_count"], x["revenue"]), reverse=True)

    recent_bookings = Booking.query.order_by(Booking.created_at.desc()).limit(8).all()
    recent_users = User.query.order_by(User.created_at.desc()).limit(6).all()

    return jsonify({
        "kpis": {
            "total_revenue": round(total_revenue, 2),
            "total_bookings": total_bookings,
            "confirmed_bookings": confirmed_bookings,
            "pending_bookings": pending_bookings,
            "cancelled_bookings": cancelled_bookings,
            "total_users": total_users,
            "active_users": active_users,
            "total_packages": total_packages,
            "published_packages": published_packages,
            "pending_payments": pending_payments,
            "successful_payments": successful_payments,
            "failed_payments": failed_payments,
        },
        "charts": {
            "months": month_keys,
            "revenue": [rev_by_month[k] for k in month_keys],
            "bookings": [book_by_month[k] for k in month_keys],
            "status_breakdown": {
                "confirmed": confirmed_bookings,
                "pending_payment": pending_bookings,
                "cancelled": cancelled_bookings,
            },
        },
        "popular_packages": pkg_rows[:6],
        "recent_bookings": [_serialize_booking(b) for b in recent_bookings],
        "recent_users": [
            {
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "role": u.role,
                "is_active_account": u.is_active_account,
                "created_at": u.created_at.strftime("%d %b %Y") if u.created_at else "",
            }
            for u in recent_users
        ],
    })


@booking_bp.route("/admin/upload", methods=["POST"])
@admin_required
def api_admin_upload():
    try:
        url = _save_uploaded_image(request.files.get("file"), prefix="pkg")
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    return jsonify({"url": url}), 201


def _apply_package_payload(pkg: TravelPackage, data: dict):
    title = (data.get("title") or "").strip()
    destination = (data.get("destination") or "").strip()
    if not title or not destination:
        raise ValueError("Package title and destination are required.")

    price = float(data.get("price_per_person") or 0)
    if price <= 0:
        raise ValueError("Price per person must be greater than 0.")

    promo_raw = data.get("promo_price")
    promo_price = None
    if promo_raw not in (None, "", 0, "0"):
        promo_price = float(promo_raw)
        if promo_price <= 0 or promo_price >= price:
            raise ValueError("Promotional price must be greater than 0 and less than the regular price.")

    days = max(1, int(data.get("duration_days") or 1))
    nights = max(0, int(data.get("duration_nights") if data.get("duration_nights") not in (None, "") else days - 1))
    capacity = max(1, int(data.get("capacity") or 20))

    pkg.title = title
    if not pkg.slug:
        base_slug = _slugify(data.get("slug") or title)
        slug = base_slug
        n = 1
        while TravelPackage.query.filter(TravelPackage.slug == slug, TravelPackage.id != pkg.id).first():
            n += 1
            slug = f"{base_slug}-{n}"
        pkg.slug = slug
    pkg.subtitle = (data.get("subtitle") or "").strip()
    pkg.destination = destination
    pkg.category = (data.get("category") or "Cultural & Heritage").strip()
    pkg.duration_days = days
    pkg.duration_nights = nights
    pkg.price_per_person = price
    pkg.promo_price = promo_price
    pkg.capacity = capacity
    pkg.hero_image = (data.get("hero_image") or DESTINATION_IMAGES.get(destination, "/img/bg.jpg")).strip()
    pkg.gallery_json = json.dumps(data.get("gallery") or [pkg.hero_image])
    pkg.description = (data.get("description") or "").strip()
    pkg.highlights_json = json.dumps([s.strip() for s in (data.get("highlights") or []) if str(s).strip()])
    pkg.inclusions_json = json.dumps([s.strip() for s in (data.get("inclusions") or []) if str(s).strip()])
    pkg.exclusions_json = json.dumps([s.strip() for s in (data.get("exclusions") or []) if str(s).strip()])
    pkg.accommodation_details = (data.get("accommodation_details") or "").strip()
    pkg.transportation_details = (data.get("transportation_details") or "").strip()
    pkg.important_info = (data.get("important_info") or "").strip()
    pkg.is_published = bool(data.get("is_published", True))
    pkg.is_featured = bool(data.get("is_featured", False))
    pkg.is_recommended = bool(data.get("is_recommended", False))


def _sync_package_children(pkg: TravelPackage, data: dict):
    # Sync dates if provided
    if "dates" in data and isinstance(data["dates"], list):
        existing_map = {d.id: d for d in pkg.dates}
        kept_ids = set()
        for row in data["dates"]:
            s_str = row.get("start_date")
            if not s_str:
                continue
            s_dt = datetime.strptime(s_str, "%Y-%m-%d").date()
            e_str = row.get("end_date")
            e_dt = (
                datetime.strptime(e_str, "%Y-%m-%d").date()
                if e_str else s_dt + timedelta(days=max(0, pkg.duration_days - 1))
            )
            slots = max(1, int(row.get("available_slots") or pkg.capacity or 20))
            override = float(row["price_override"]) if row.get("price_override") not in (None, "") else None
            row_id = row.get("id")
            if row_id and int(row_id) in existing_map:
                d_obj = existing_map[int(row_id)]
                d_obj.start_date = s_dt
                d_obj.end_date = e_dt
                d_obj.available_slots = slots
                d_obj.price_override = override
                d_obj.is_active = bool(row.get("is_active", True))
                kept_ids.add(d_obj.id)
            else:
                db.session.add(PackageDate(
                    package_id=pkg.id,
                    start_date=s_dt,
                    end_date=e_dt,
                    available_slots=slots,
                    booked_slots=0,
                    price_override=override,
                    is_active=bool(row.get("is_active", True)),
                ))
        for d_id, d_obj in existing_map.items():
            if d_id not in kept_ids:
                if d_obj.booked_slots and d_obj.booked_slots > 0:
                    d_obj.is_active = False
                else:
                    db.session.delete(d_obj)

    # Sync itinerary days if provided
    if "itinerary_days" in data and isinstance(data["itinerary_days"], list):
        for old_day in list(pkg.itinerary_days):
            db.session.delete(old_day)
        db.session.flush()
        for idx, day in enumerate(data["itinerary_days"], start=1):
            db.session.add(PackageItineraryDay(
                package_id=pkg.id,
                day_number=int(day.get("day_number") or idx),
                title=(day.get("title") or f"Day {idx}").strip(),
                summary=(day.get("summary") or "").strip(),
                image_url=(day.get("image_url") or pkg.hero_image or "").strip(),
                meals=(day.get("meals") or "").strip(),
                transport=(day.get("transport") or "").strip(),
                activities_json=json.dumps(day.get("activities") or []),
                optional_activities_json=json.dumps(day.get("optional_activities") or []),
            ))


@booking_bp.route("/admin/packages", methods=["GET", "POST"])
@admin_required
def api_admin_packages():
    if request.method == "GET":
        pkgs = TravelPackage.query.order_by(TravelPackage.updated_at.desc()).all()
        return jsonify({
            "packages": [_serialize_package_card(p) for p in pkgs],
            "destinations": sorted({p.destination for p in pkgs if p.destination}),
        })

    data = request.get_json(silent=True) or {}
    pkg = TravelPackage()
    try:
        _apply_package_payload(pkg, data)
    except (ValueError, TypeError) as e:
        return jsonify({"error": str(e)}), 400

    db.session.add(pkg)
    db.session.flush()
    try:
        _sync_package_children(pkg, data)
    except (ValueError, TypeError) as e:
        db.session.rollback()
        return jsonify({"error": f"Invalid dates or itinerary data: {e}"}), 400

    db.session.commit()
    return jsonify({
        "package": _serialize_package_detail(pkg, include_past_dates=True),
        "message": f"Created package '{pkg.title}'.",
    }), 201


@booking_bp.route("/admin/packages/<int:pkg_id>", methods=["GET", "PUT", "DELETE"])
@admin_required
def api_admin_package_detail(pkg_id):
    pkg = db.session.get(TravelPackage, pkg_id)
    if not pkg:
        return jsonify({"error": "Travel package not found."}), 404

    if request.method == "GET":
        return jsonify({"package": _serialize_package_detail(pkg, include_past_dates=True)})

    if request.method == "PUT":
        data = request.get_json(silent=True) or {}
        try:
            _apply_package_payload(pkg, data)
            _sync_package_children(pkg, data)
        except (ValueError, TypeError) as e:
            db.session.rollback()
            return jsonify({"error": str(e)}), 400
        db.session.commit()
        return jsonify({
            "package": _serialize_package_detail(pkg, include_past_dates=True),
            "message": f"Updated package '{pkg.title}'.",
        })

    # DELETE
    if Booking.query.filter_by(package_id=pkg.id).first():
        pkg.is_published = False
        db.session.commit()
        return jsonify({
            "message": f"'{pkg.title}' has existing bookings, so it was unpublished instead of deleted.",
            "unpublished": True,
        })
    title = pkg.title
    db.session.delete(pkg)
    db.session.commit()
    return jsonify({"message": f"Deleted package '{title}'."})


@booking_bp.route("/admin/packages/<int:pkg_id>/toggle-publish", methods=["POST"])
@admin_required
def api_admin_package_toggle_publish(pkg_id):
    pkg = db.session.get(TravelPackage, pkg_id)
    if not pkg:
        return jsonify({"error": "Travel package not found."}), 404
    pkg.is_published = not pkg.is_published
    db.session.commit()
    state = "published" if pkg.is_published else "unpublished"
    return jsonify({
        "is_published": pkg.is_published,
        "message": f"'{pkg.title}' is now {state}.",
    })


@booking_bp.route("/admin/bookings", methods=["GET"])
@admin_required
def api_admin_bookings():
    status = (request.args.get("status") or "").strip()
    q = (request.args.get("q") or "").strip().lower()
    rows = Booking.query.order_by(Booking.created_at.desc()).all()
    result = []
    for b in rows:
        if status and b.status != status:
            continue
        ser = _serialize_booking(b)
        if q:
            hay = f"{ser['reference']} {ser['customer_name']} {ser['customer_email']} {ser['package_title']}".lower()
            if q not in hay:
                continue
        result.append(ser)
    return jsonify({"bookings": result})


@booking_bp.route("/admin/bookings/<int:booking_id>/status", methods=["POST"])
@admin_required
def api_admin_booking_status(booking_id):
    b = db.session.get(Booking, booking_id)
    if not b:
        return jsonify({"error": "Booking not found."}), 404
    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").strip()
    if new_status not in ("pending_payment", "confirmed", "completed", "cancelled"):
        return jsonify({"error": "Invalid booking status."}), 400
    prev = b.status
    b.status = new_status
    if new_status == "cancelled" and prev != "cancelled" and b.package_date:
        b.package_date.booked_slots = max(0, (b.package_date.booked_slots or 0) - b.travellers)
    db.session.commit()
    return jsonify({
        "booking": _serialize_booking(b),
        "message": f"Booking {b.reference} updated to {new_status.replace('_', ' ')}.",
    })


@booking_bp.route("/admin/users/<int:user_id>", methods=["GET", "PUT"])
@admin_required
def api_admin_user_detail(user_id):
    u = db.session.get(User, user_id)
    if not u:
        return jsonify({"error": "User not found."}), 404

    if request.method == "PUT":
        data = request.get_json(silent=True) or {}
        name = (data.get("name") or u.name).strip()
        phone = (data.get("phone") if data.get("phone") is not None else u.phone or "").strip()
        role = (data.get("role") or u.role).strip()
        if u.id == current_user.id and role != "admin":
            return jsonify({"error": "You cannot remove your own administrator role."}), 400
        if role not in ("traveller", "admin"):
            return jsonify({"error": "Invalid role."}), 400
        u.name = name or u.name
        u.phone = phone
        u.role = role
        db.session.commit()

    bookings = Booking.query.filter_by(user_id=u.id).order_by(Booking.created_at.desc()).all()
    payments = Payment.query.filter_by(user_id=u.id).order_by(Payment.created_at.desc()).all()
    return jsonify({
        "user": {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "phone": u.phone or "",
            "avatar_url": u.avatar_url or "",
            "role": u.role,
            "is_admin": u.is_admin,
            "is_active_account": u.is_active_account,
            "created_at": u.created_at.strftime("%d %b %Y") if u.created_at else "",
        },
        "bookings": [_serialize_booking(b) for b in bookings],
        "payments": [_serialize_payment(p) for p in payments],
        "message": "User details updated." if request.method == "PUT" else None,
    })
