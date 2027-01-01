"""Idempotent seeder for commercial travel packages, itineraries, dates, and promo codes."""
import json
from datetime import date, timedelta

from models import (PackageDate, PackageItineraryDay, PromoCode, TravelPackage,
                    db)


def _future_dates(duration_days: int, base_capacity: int = 20):
    today = date.today()
    offsets = [7, 14, 21, 35, 49, 63]
    rows = []
    for off in offsets:
        s = today + timedelta(days=off)
        e = s + timedelta(days=max(1, duration_days - 1))
        rows.append((s, e, base_capacity))
    return rows


PACKAGES_DATA = [
    {
        "slug": "penang-heritage-street-food-discovery",
        "title": "Penang Heritage & Street Food Discovery",
        "subtitle": "UNESCO George Town murals, Peranakan mansions, Penang Hill funicular, and iconic hawker trails",
        "destination": "Penang",
        "category": "Cultural & Heritage",
        "duration_days": 3,
        "duration_nights": 2,
        "price_per_person": 890.0,
        "promo_price": 760.0,
        "capacity": 20,
        "hero_image": "/img/region/penang.jpg",
        "gallery": ["/img/region/penang.jpg", "/img/bg.jpg"],
        "description": (
            "Explore George Town's UNESCO World Heritage quarter on a thoughtfully paced 3-day getaway. "
            "Pair guided walks through historic clan jetties and Peranakan shophouses with curated evening "
            "hawker tastings along Gurney Drive and Chulia Street, plus panoramic views from Penang Hill."
        ),
        "highlights": [
            "Guided UNESCO George Town heritage & street art walking tour",
            "Fast-track Penang Hill funicular tickets and Kek Lok Si Temple visit",
            "Curated evening street food tasting at Gurney Drive & Chulia Street",
            "Private guided entry to Pinang Peranakan Mansion & Blue Mansion",
            "2 nights at a 4-star boutique heritage hotel with daily breakfast",
        ],
        "inclusions": [
            "2 nights boutique hotel accommodation in George Town (twin/double sharing)",
            "Daily hotel breakfast (2x) and 1 curated Peranakan welcome lunch",
            "Return Penang International Airport or Butterworth station transfers",
            "Licensed local heritage guide for Day 1 and Day 2",
            "Entrance tickets to Penang Hill Funicular and Pinang Peranakan Mansion",
            "Air-conditioned private transport for all scheduled transfers",
        ],
        "exclusions": [
            "Domestic or international flights to Penang",
            "Personal expenses, shopping, and unscheduled meals",
            "Travel insurance (recommended prior to departure)",
            "Optional sunset cruise or Batu Ferringhi water sports",
        ],
        "accommodation_details": (
            "Stay 2 nights at George Town Heritage Boutique Hotel (4-star) located within walking distance "
            "of Armenian Street and Clan Jetties. Rooms include Wi-Fi, rain shower, and daily buffet breakfast."
        ),
        "transportation_details": (
            "Private air-conditioned MPV or executive coach for airport transfers and hillside excursions; "
            "George Town core is explored comfortably on foot."
        ),
        "important_info": (
            "Wear comfortable walking shoes and lightweight breathable clothing. Modest attire covering "
            "shoulders and knees is required when visiting Kek Lok Si Temple. Vegetarian food options are "
            "available upon request during checkout."
        ),
        "is_published": True,
        "is_featured": True,
        "is_recommended": True,
        "itinerary": [
            {
                "day_number": 1,
                "title": "Arrival, UNESCO George Town & Clan Jetties",
                "summary": "Arrive in Penang, check in to your heritage hotel, and explore the iconic street art and waterfront clan villages.",
                "image_url": "/img/region/penang.jpg",
                "meals": "Welcome Peranakan Lunch",
                "transport": "Private Airport Transfer & Guided Walking Tour",
                "activities": [
                    {"time": "11:00", "title": "Arrival & Hotel Check-in", "description": "Meet our local representative at Penang International Airport and transfer to your boutique hotel in George Town.", "duration": "1 hr 30 mins"},
                    {"time": "13:00", "title": "Peranakan Welcome Lunch", "description": "Enjoy authentic Nyonya dishes in a restored 19th-century shophouse.", "duration": "1 hr 15 mins"},
                    {"time": "15:00", "title": "Armenian Street & Chew Jetty Walk", "description": "Discover renowned murals, traditional artisan workshops, and the wooden stilt village of Chew Jetty.", "duration": "2 hrs 30 mins"},
                    {"time": "19:00", "title": "Chulia Street Night Hawker Trail", "description": "Free evening to sample wonton mee, char kway teow, and satay along Chulia Street.", "duration": "2 hrs"},
                ],
                "optional_activities": [
                    {"title": "Trishaw Heritage Evening Ride", "description": "45-minute guided trishaw ride through illuminated colonial streets.", "price": 65.0},
                ],
            },
            {
                "day_number": 2,
                "title": "Penang Hill, Kek Lok Si & Gurney Drive",
                "summary": "Ascend to the cool heights of Penang Hill, admire Southeast Asia's largest Buddhist temple, and dine by the sea.",
                "image_url": "/img/region/penang.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private Air-Conditioned Vehicle & Funicular",
                "activities": [
                    {"time": "08:30", "title": "Penang Hill Funicular Ascent", "description": "Ride the historic funicular railway to 833m above sea level for sweeping island views and rainforest trails.", "duration": "3 hrs"},
                    {"time": "12:30", "title": "Kek Lok Si Temple Complex", "description": "Explore the Seven-Tier Pagoda of Ten Thousand Buddhas and bronze Guan Yin pavilion.", "duration": "2 hrs"},
                    {"time": "15:30", "title": "Pinang Peranakan Mansion", "description": "Guided tour of the opulent emerald-green courtyard mansion showcasing over 1,000 antiques.", "duration": "1 hr 30 mins"},
                    {"time": "18:30", "title": "Gurney Drive Waterfront Hawker Centre", "description": "Taste Penang Assam Laksa, rojak, and grilled seafood by the promenade.", "duration": "2 hrs"},
                ],
                "optional_activities": [
                    {"title": "The Habitat Rainforest Canopy Walk", "description": "Entry to Curtis Crest Treetop Walk and Langur Way Canopy Walk on Penang Hill.", "price": 75.0},
                ],
            },
            {
                "day_number": 3,
                "title": "Fort Cornwallis, Local Markets & Departure",
                "summary": "Morning heritage stroll, souvenir shopping for nutmeg and tambun biscuits, and transfer to the airport.",
                "image_url": "/img/region/penang.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private Airport Departure Transfer",
                "activities": [
                    {"time": "09:00", "title": "Fort Cornwallis & Esplanade", "description": "Visit the historic 18th-century British star fort and seafront promenade.", "duration": "1 hr 30 mins"},
                    {"time": "11:00", "title": "Chowrasta Market & Local Delicacies", "description": "Pick up traditional Penang white coffee, nutmeg balm, and freshly baked pastries.", "duration": "1 hr 30 mins"},
                    {"time": "13:30", "title": "Hotel Check-out & Airport Transfer", "description": "Private transfer back to Penang International Airport for your onward flight.", "duration": "1 hr"},
                ],
                "optional_activities": [],
            },
        ],
    },
    {
        "slug": "langkawi-island-escape-geoforest-adventure",
        "title": "Langkawi Island Escape & Geoforest Adventure",
        "subtitle": "SkyCab & Sky Bridge, Kilim UNESCO Mangrove Safari, island hopping, and beachfront sunsets",
        "destination": "Langkawi",
        "category": "Island & Beach",
        "duration_days": 4,
        "duration_nights": 3,
        "price_per_person": 1450.0,
        "promo_price": 1280.0,
        "capacity": 16,
        "hero_image": "/img/region/langkawi.jpg",
        "gallery": ["/img/region/langkawi.jpg", "/img/bg.jpg"],
        "description": (
            "Unwind across 99 emerald islands on a 4-day Langkawi retreat blending luxury beachfront leisure "
            "with thrilling natural wonders. Glide above ancient rainforests on the SkyCab, cruise through "
            "Kilim Karst Geoforest mangroves, and swim in the turquoise waters of Pulau Dayang Bunting."
        ),
        "highlights": [
            "Express Lane Langkawi SkyCab & Sky Bridge admission",
            "Half-day Kilim Karst UNESCO Geoforest mangrove boat safari",
            "3-island hopping speedboat excursion (Dayang Bunting, Singa Besar, Beras Basah)",
            "3 nights beachfront resort stay at Pantai Cenang with daily breakfast",
            "Duty-free shopping visit in Kuah Town & Eagle Square",
        ],
        "inclusions": [
            "3 nights 4-star beachfront resort at Pantai Cenang with daily breakfast",
            "Return Langkawi International Airport private transfers",
            "SkyCab Express Lane + Sky Bridge walkway tickets",
            "Kilim Geoforest Park boat charter with nature guide & floating restaurant lunch",
            "Island hopping speedboat tour with safety jackets",
        ],
        "exclusions": [
            "Flights or ferry tickets to Langkawi",
            "Meals not listed in the itinerary",
            "Optional sunset dinner yacht cruise or jet-ski rentals",
            "Personal travel insurance",
        ],
        "accommodation_details": (
            "3 nights at Cenang Beachfront Resort & Spa with direct sandy beach access, lagoon swimming pool, "
            "and sea-breeze dining pavilion."
        ),
        "transportation_details": (
            "Private air-conditioned MPV for island transfers, licensed speedboats for marine excursions, "
            "and covered wooden longboats for mangrove exploration."
        ),
        "important_info": (
            "Bring swimwear, reef-safe sunscreen, sunglasses, and a dry bag for boat trips. SkyCab operations "
            "are subject to wind conditions; alternative timeslots are automatically arranged if needed."
        ),
        "is_published": True,
        "is_featured": True,
        "is_recommended": True,
        "itinerary": [
            {
                "day_number": 1,
                "title": "Arrival & Pantai Cenang Sunset",
                "summary": "Touch down in Langkawi, settle into your beachfront resort, and enjoy golden hour along Pantai Cenang.",
                "image_url": "/img/region/langkawi.jpg",
                "meals": "Welcome Tropical Drink",
                "transport": "Private Airport Transfer",
                "activities": [
                    {"time": "14:00", "title": "Airport Meet & Resort Check-in", "description": "Warm island welcome at Langkawi Airport followed by transfer to Pantai Cenang.", "duration": "1 hr"},
                    {"time": "16:30", "title": "Pantai Cenang Beach Leisure", "description": "Swim in the Andaman Sea or relax by the resort infinity pool.", "duration": "2 hrs"},
                    {"time": "18:30", "title": "Sunset Walk & Beachfront Dining", "description": "Watch the sky turn amber along Cenang strip and explore seaside seafood restaurants.", "duration": "2 hrs"},
                ],
                "optional_activities": [
                    {"title": "Sunset Dinner Yacht Cruise", "description": "3-hour Andaman Sea sailing cruise with BBQ dinner and saltwater jacuzzi net.", "price": 240.0},
                ],
            },
            {
                "day_number": 2,
                "title": "Kilim Karst UNESCO Geoforest Safari",
                "summary": "Navigate dramatic limestone cliffs, bat caves, and eagle habitats in a UNESCO Global Geopark.",
                "image_url": "/img/region/langkawi.jpg",
                "meals": "Breakfast & Floating Restaurant Lunch",
                "transport": "Private Transfer & Mangrove Safari Boat",
                "activities": [
                    {"time": "09:00", "title": "Kilim Mangrove Boat Expedition", "description": "Cruise past 500-million-year-old limestone formations, visit Gua Kelawar bat cave, and observe wild Brahminy kites.", "duration": "3 hrs 30 mins"},
                    {"time": "12:45", "title": "Floating Fish Farm Lunch", "description": "Freshly prepared Malaysian seafood lunch on a scenic floating pontoon.", "duration": "1 hr 15 mins"},
                    {"time": "15:00", "title": "Tanjung Rhu Beach Relaxation", "description": "Spend the afternoon on Langkawi's quietest powdery white-sand beach.", "duration": "2 hrs"},
                ],
                "optional_activities": [
                    {"title": "Guided Mangrove Kayaking Add-on", "description": "Paddle quietly through narrow mangrove channels with a naturalist guide.", "price": 120.0},
                ],
            },
            {
                "day_number": 3,
                "title": "SkyCab, Sky Bridge & Island Hopping",
                "summary": "Soar over Gunung Mat Chincang in the morning and explore Langkawi's southern islands by speedboat.",
                "image_url": "/img/region/langkawi.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private Transfer, Cable Car & Speedboat",
                "activities": [
                    {"time": "09:00", "title": "Langkawi SkyCab & Sky Bridge", "description": "Ascend the steepest cable car in the world to the curved suspension bridge 660m above sea level.", "duration": "2 hrs 30 mins"},
                    {"time": "13:30", "title": "Southern Island Hopping Tour", "description": "Visit Lake of the Pregnant Maiden (Dayang Bunting), eagle-watching cove, and Beras Basah Island.", "duration": "3 hrs 30 mins"},
                ],
                "optional_activities": [],
            },
            {
                "day_number": 4,
                "title": "Eagle Square, Duty-Free Kuah & Departure",
                "summary": "Photo stop at Dataran Lang, duty-free shopping in Kuah, and private transfer to the airport.",
                "image_url": "/img/region/langkawi.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private Airport Departure Transfer",
                "activities": [
                    {"time": "09:30", "title": "Dataran Lang (Eagle Square) & Kuah", "description": "Visit the iconic 12-metre eagle landmark and browse duty-free chocolates and crafts.", "duration": "2 hrs"},
                    {"time": "12:30", "title": "Airport Transfer", "description": "Transfer to Langkawi International Airport for departure.", "duration": "1 hr"},
                ],
                "optional_activities": [],
            },
        ],
    },
    {
        "slug": "kuala-lumpur-skyline-culture-experience",
        "title": "Kuala Lumpur Skyline & Culture Experience",
        "subtitle": "Petronas Twin Towers, Batu Caves, Islamic Arts Museum, and Bukit Bintang culinary nights",
        "destination": "Kuala Lumpur",
        "category": "City & Culinary",
        "duration_days": 3,
        "duration_nights": 2,
        "price_per_person": 780.0,
        "promo_price": None,
        "capacity": 24,
        "hero_image": "/img/region/kl.jpg",
        "gallery": ["/img/region/kl.jpg", "/img/bg.jpg"],
        "description": (
            "Experience Malaysia's dynamic capital where gleaming skyscrapers stand alongside colonial "
            "squares and century-old temples. Includes timed entry to Petronas Twin Towers Skybridge, "
            "a morning excursion to Batu Caves, and guided access to KL's finest museums and night food streets."
        ),
        "highlights": [
            "Timed tickets to Petronas Twin Towers Skybridge & Observation Deck",
            "Morning guided excursion to Batu Caves & Thean Hou Temple",
            "Entry to Islamic Arts Museum Malaysia and KL Forest Eco Park",
            "Evening Jalan Alor & Petaling Street culinary discovery",
            "2 nights at a central 4-star KLCC / Bukit Bintang hotel",
        ],
        "inclusions": [
            "2 nights 4-star city-centre hotel accommodation with daily breakfast",
            "KLIA / KLIA2 airport transfers (private vehicle)",
            "Petronas Twin Towers Skybridge & Level 86 Observation Deck ticket",
            "Islamic Arts Museum Malaysia admission",
            "Half-day private driver-guide for Batu Caves & heritage landmarks",
        ],
        "exclusions": [
            "Flights to Kuala Lumpur",
            "Lunch and dinner unless specified",
            "Personal shopping and optional KL Tower Sky Box tickets",
        ],
        "accommodation_details": (
            "2 nights at KLCC Executive City Hotel (4-star) featuring rooftop pool views of the skyline "
            "and direct access to Bukit Bintang walkways."
        ),
        "transportation_details": (
            "Private air-conditioned sedan/MPV for airport transfers and Batu Caves; central KL attractions "
            "connected via covered pedestrian walkways and private transfers."
        ),
        "important_info": (
            "Petronas Twin Towers tickets are strictly timed; please carry valid photo ID or passport. "
            "Modest attire is required at Batu Caves."
        ),
        "is_published": True,
        "is_featured": True,
        "is_recommended": False,
        "itinerary": [
            {
                "day_number": 1,
                "title": "Arrival, KLCC Park & Jalan Alor Night Food",
                "summary": "Arrive in Kuala Lumpur, take in the Twin Towers skyline, and savour iconic street food.",
                "image_url": "/img/region/kl.jpg",
                "meals": "Evening Street Food Tasting",
                "transport": "Private Airport Transfer",
                "activities": [
                    {"time": "13:00", "title": "Arrival & Hotel Check-in", "description": "Private transfer from KLIA to your central KLCC hotel.", "duration": "1 hr 30 mins"},
                    {"time": "16:00", "title": "Petronas Twin Towers Skybridge", "description": "Ascend to the 41st-floor Skybridge and 86th-floor Observation Deck.", "duration": "1 hr 30 mins"},
                    {"time": "19:30", "title": "Jalan Alor Food Street", "description": "Sample grilled chicken wings, satay, and durian desserts along KL's famed night food street.", "duration": "2 hrs"},
                ],
                "optional_activities": [
                    {"title": "Aquaria KLCC Admission", "description": "Walk through the 90-metre underwater oceanarium tunnel.", "price": 75.0},
                ],
            },
            {
                "day_number": 2,
                "title": "Batu Caves, Heritage Core & Islamic Arts Museum",
                "summary": "Climb the colourful steps of Batu Caves, explore Merdeka Square, and tour world-class galleries.",
                "image_url": "/img/region/kl.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private Driver-Guide",
                "activities": [
                    {"time": "08:30", "title": "Batu Caves Limestone Sanctuary", "description": "Beat the midday heat as you explore the cathedral caves and golden statue.", "duration": "2 hrs"},
                    {"time": "11:30", "title": "Merdeka Square & Central Market", "description": "Admire Sultan Abdul Samad Building and browse Malaysian batik and pewter crafts.", "duration": "2 hrs"},
                    {"time": "14:30", "title": "Islamic Arts Museum Malaysia", "description": "Explore architectural scale models, calligraphy, and textiles in Southeast Asia's premier museum.", "duration": "2 hrs"},
                    {"time": "17:30", "title": "Thean Hou Temple at Sunset", "description": "Six-tiered hilltop temple with sweeping views over the city skyline.", "duration": "1 hr"},
                ],
                "optional_activities": [
                    {"title": "KL Tower Sky Box Experience", "description": "Step onto the glass floor box suspended 300m above the city.", "price": 85.0},
                ],
            },
            {
                "day_number": 3,
                "title": "KL Forest Eco Park, Bukit Bintang & Departure",
                "summary": "Morning canopy walk in an urban rainforest followed by shopping and airport transfer.",
                "image_url": "/img/region/kl.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private Airport Departure Transfer",
                "activities": [
                    {"time": "09:00", "title": "KL Forest Eco Park Canopy Walk", "description": "Stroll across suspension bridges inside one of the world's oldest urban rainforest reserves.", "duration": "1 hr 30 mins"},
                    {"time": "11:00", "title": "Pavilion KL & Bukit Bintang", "description": "Last-minute shopping and coffee before check-out.", "duration": "1 hr 30 mins"},
                    {"time": "13:30", "title": "Departure Transfer to KLIA", "description": "Private vehicle transfer to the airport.", "duration": "1 hr"},
                ],
                "optional_activities": [],
            },
        ],
    },
    {
        "slug": "kota-kinabalu-borneo-nature-islands",
        "title": "Kota Kinabalu Borneo Nature & Islands",
        "subtitle": "Kinabalu Park UNESCO rainforest, Sapi & Manukan coral islands, and Mari Mari Cultural Village",
        "destination": "Kota Kinabalu",
        "category": "Nature & Adventure",
        "duration_days": 4,
        "duration_nights": 3,
        "price_per_person": 1520.0,
        "promo_price": 1340.0,
        "capacity": 16,
        "hero_image": "/img/region/kk.jpg",
        "gallery": ["/img/region/kk.jpg", "/img/bg.jpg"],
        "description": (
            "Discover Sabah's extraordinary biodiversity from highland cloud forests to coral-ringed islands. "
            "Journey to UNESCO-listed Kinabalu Park, snorkel crystal waters at Tunku Abdul Rahman Marine Park, "
            "and immerse yourself in indigenous traditions at Mari Mari Cultural Village."
        ),
        "highlights": [
            "Full-day highland excursion to UNESCO Kinabalu Park & Kundasang viewpoints",
            "Snorkelling day trip to Sapi & Manukan Islands with BBQ lunch",
            "Guided visit to Mari Mari Cultural Village (5 Sabah ethnic houses)",
            "Sunset viewing at Tanjung Aru Beach & Kota Kinabalu City Mosque",
            "3 nights waterfront city hotel in Kota Kinabalu with daily breakfast",
        ],
        "inclusions": [
            "3 nights 4-star waterfront hotel in Kota Kinabalu with daily breakfast",
            "Return Kota Kinabalu International Airport private transfers",
            "Kinabalu Park guided day tour with park conservation fee & local lunch",
            "Tunku Abdul Rahman Marine Park return speedboat, snorkel gear & island BBQ lunch",
            "Mari Mari Cultural Village entry, guided tour, and traditional lunch",
        ],
        "exclusions": [
            "Domestic/international airfare to Kota Kinabalu",
            "Mount Kinabalu summit climb permit (day park visit only)",
            "Personal expenses and optional Klias Riverfirefly cruise",
        ],
        "accommodation_details": (
            "3 nights at KK Waterfront Marina Hotel (4-star), steps away from Jesselton Point jetty "
            "and the waterfront seafood market."
        ),
        "transportation_details": (
            "Private highland-ready MPV for Kinabalu Park, licensed marine park speedboats from Jesselton Point, "
            "and private city transfers."
        ),
        "important_info": (
            "Highland temperatures at Kinabalu Park can drop to 16°C — bring a light jacket and walking shoes. "
            "Marine park conservation fees are fully included."
        ),
        "is_published": True,
        "is_featured": True,
        "is_recommended": True,
        "itinerary": [
            {
                "day_number": 1,
                "title": "Arrival, City Mosque & Tanjung Aru Sunset",
                "summary": "Arrive in Sabah's coastal capital, admire the floating mosque, and catch a legendary Borneo sunset.",
                "image_url": "/img/region/kk.jpg",
                "meals": "Welcome Refreshment",
                "transport": "Private Airport & City Transfer",
                "activities": [
                    {"time": "13:30", "title": "Arrival & Hotel Check-in", "description": "Meet our Sabah guide at KKIA and transfer to your waterfront hotel.", "duration": "1 hr"},
                    {"time": "16:00", "title": "Kota Kinabalu City Mosque & Signal Hill", "description": "Photo stop at the lagoon-ringed City Mosque and panoramic observatory.", "duration": "1 hr 30 mins"},
                    {"time": "17:45", "title": "Tanjung Aru Beach Sunset", "description": "Enjoy fresh tropical juices while watching one of Southeast Asia's best sunsets.", "duration": "1 hr 30 mins"},
                ],
                "optional_activities": [],
            },
            {
                "day_number": 2,
                "title": "UNESCO Kinabalu Park & Kundasang Highlands",
                "summary": "Travel into the Crocker Range for cool mountain air, botanical gardens, and dramatic views of Mount Kinabalu.",
                "image_url": "/img/region/kk.jpg",
                "meals": "Breakfast & Highland Lunch",
                "transport": "Private Highland MPV",
                "activities": [
                    {"time": "07:30", "title": "Scenic Drive to Nabalu & Kinabalu Park", "description": "Stop at Nabalu native craft market before ascending to 1,564m at Kinabalu Park HQ.", "duration": "2 hrs 30 mins"},
                    {"time": "10:30", "title": "Guided Mountain Botanical Garden Walk", "description": "Discover rare montane orchids, pitcher plants, and highland birdlife.", "duration": "2 hrs"},
                    {"time": "13:00", "title": "Kundasang Lunch & Mountain Viewpoint", "description": "Enjoy a warm Sabah lunch with sweeping views of Mount Kinabalu's granite peaks.", "duration": "2 hrs"},
                ],
                "optional_activities": [
                    {"title": "Desa Dairy Farm Highland Visit", "description": "Visit Sabah's scenic highland pasture with fresh gelato tasting.", "price": 55.0},
                ],
            },
            {
                "day_number": 3,
                "title": "Tunku Abdul Rahman Marine Park Islands",
                "summary": "Snorkel vibrant coral reefs and relax on white sands at Sapi and Manukan Islands.",
                "image_url": "/img/region/kk.jpg",
                "meals": "Breakfast & Island BBQ Lunch",
                "transport": "Speedboat from Jesselton Point",
                "activities": [
                    {"time": "08:30", "title": "Boat to Sapi Island", "description": "15-minute speedboat ride to clear emerald waters ideal for snorkelling.", "duration": "3 hrs"},
                    {"time": "12:00", "title": "Manukan Island BBQ Lunch", "description": "Grilled seafood and tropical fruits under casuarina trees, followed by beach time.", "duration": "3 hrs"},
                    {"time": "18:30", "title": "KK Waterfront Seafood Night Market", "description": "Free evening to explore Sabah's lively seafood stalls and handicraft market.", "duration": "2 hrs"},
                ],
                "optional_activities": [
                    {"title": "Coral Flyer Island Zipline", "description": "Zip across the ocean channel between Gaya and Sapi Islands.", "price": 95.0},
                ],
            },
            {
                "day_number": 4,
                "title": "Mari Mari Cultural Village & Departure",
                "summary": "Experience traditional Sabah longhouses, bamboo cooking, and cultural dances before your flight.",
                "image_url": "/img/region/kk.jpg",
                "meals": "Breakfast & Traditional Village Lunch",
                "transport": "Private Transfer to Village & Airport",
                "activities": [
                    {"time": "09:00", "title": "Mari Mari Cultural Village Tour", "description": "Interactive tour of Dusun, Rungus, Lundayeh, Bajau, and Murut heritage homes.", "duration": "3 hrs"},
                    {"time": "13:30", "title": "Airport Departure Transfer", "description": "Private transfer to Kota Kinabalu International Airport.", "duration": "1 hr"},
                ],
                "optional_activities": [],
            },
        ],
    },
    {
        "slug": "melaka-historic-unesco-weekend-retreat",
        "title": "Melaka Historic UNESCO Weekend Retreat",
        "subtitle": "Dutch Square, A Famosa, Melaka River Cruise, Baba & Nyonya Heritage Museum, and Jonker Walk",
        "destination": "Melaka",
        "category": "Cultural & Heritage",
        "duration_days": 2,
        "duration_nights": 1,
        "price_per_person": 460.0,
        "promo_price": 395.0,
        "capacity": 24,
        "hero_image": "/img/region/melaka.jpg",
        "gallery": ["/img/region/melaka.jpg", "/img/bg.jpg"],
        "description": (
            "Step back through 600 years of maritime history on a refined 2-day heritage escape in Melaka. "
            "Stay along the scenic Melaka River, explore Portuguese and Dutch landmarks, cruise past illuminated "
            "murals at dusk, and savour authentic Baba Nyonya cuisine."
        ),
        "highlights": [
            "Guided UNESCO heritage walk: Dutch Square, St. Paul's Hill & A Famosa",
            "Evening Melaka River Cruise past heritage bridges and murals",
            "Guided entry to Baba & Nyonya Heritage Museum",
            "Sunset visit to Melaka Straits Floating Mosque",
            "1 night riverside boutique hotel stay with breakfast",
        ],
        "inclusions": [
            "1 night 4-star Melaka riverside hotel accommodation with breakfast",
            "Melaka River Cruise boarding ticket",
            "Baba & Nyonya Heritage Museum & Sultanate Palace Museum tickets",
            "1 authentic Nyonya lunch near Jonker Street",
            "Licensed local heritage guide for Day 1 walking tour",
        ],
        "exclusions": [
            "Intercity transport to Melaka (optional private KL-Melaka transfer available)",
            "Dinner and personal purchases at Jonker Street",
            "Personal travel insurance",
        ],
        "accommodation_details": (
            "1 night at Melaka Riverside Boutique Hotel (4-star), a 5-minute walk from Jonker Street "
            "and Dutch Square."
        ),
        "transportation_details": (
            "Historic core explored on foot with private air-conditioned shuttle for Melaka Straits Mosque."
        ),
        "important_info": (
            "Jonker Street Night Market operates on Friday, Saturday, and Sunday evenings. Midweek stays "
            "feature quieter museum access and riverside cafes."
        ),
        "is_published": True,
        "is_featured": False,
        "is_recommended": True,
        "itinerary": [
            {
                "day_number": 1,
                "title": "UNESCO Heritage Walk, River Cruise & Jonker Street",
                "summary": "Explore Melaka's iconic red square, hilltop ruins, and glide down the river at twilight.",
                "image_url": "/img/region/melaka.jpg",
                "meals": "Nyonya Heritage Lunch",
                "transport": "Guided Walking Tour & River Boat",
                "activities": [
                    {"time": "10:00", "title": "Dutch Square, St. Paul's Hill & A Famosa", "description": "Guided tour of Christ Church, Stadthuys, and the 16th-century Portuguese fortress gate.", "duration": "2 hrs"},
                    {"time": "12:30", "title": "Authentic Nyonya Lunch", "description": "Savour ayam pongteh, pai tee, and cendol in a heritage dining house.", "duration": "1 hr 15 mins"},
                    {"time": "14:30", "title": "Baba & Nyonya Heritage Museum", "description": "Tour a grand 19th-century Peranakan family residence filled with antique heirlooms.", "duration": "1 hr 30 mins"},
                    {"time": "18:30", "title": "Melaka River Cruise & Jonker Walk", "description": "45-minute twilight river cruise followed by evening exploration along Jonker Street.", "duration": "2 hrs 30 mins"},
                ],
                "optional_activities": [
                    {"title": "Return Private Transfer from Kuala Lumpur", "description": "Door-to-door private MPV transfer between KL and Melaka.", "price": 180.0},
                ],
            },
            {
                "day_number": 2,
                "title": "Sultanate Palace, Straits Mosque & Departure",
                "summary": "Morning museum visit, coastal mosque views, and famous Klebang refreshments before heading home.",
                "image_url": "/img/region/melaka.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private Local Shuttle",
                "activities": [
                    {"time": "09:00", "title": "Melaka Sultanate Palace Museum", "description": "Explore the reconstructed wooden palace showcasing 15th-century Malay royal court history.", "duration": "1 hr 30 mins"},
                    {"time": "11:00", "title": "Melaka Straits Mosque & Cheng Hoon Teng", "description": "Visit Malaysia's oldest functioning Chinese temple and the seaside floating mosque.", "duration": "1 hr 30 mins"},
                    {"time": "13:00", "title": "Check-out & Onward Journey", "description": "Leisurely departure with optional stop at Klebang.", "duration": "1 hr"},
                ],
                "optional_activities": [],
            },
        ],
    },
    {
        "slug": "penang-langkawi-twin-islands-grand-tour",
        "title": "Penang & Langkawi Twin Islands Grand Tour",
        "subtitle": "Best of Northern Malaysia: UNESCO George Town heritage combined with Langkawi beaches & mangroves",
        "destination": "Langkawi",
        "category": "Family Getaway",
        "duration_days": 5,
        "duration_nights": 4,
        "price_per_person": 1980.0,
        "promo_price": 1790.0,
        "capacity": 16,
        "hero_image": "/img/bg.jpg",
        "gallery": ["/img/bg.jpg", "/img/region/penang.jpg", "/img/region/langkawi.jpg"],
        "description": (
            "Combine two of Malaysia's most celebrated island destinations in one seamless 5-day holiday. "
            "Spend two days soaking up Penang's heritage streets and culinary scene before hopping over to "
            "Langkawi for cable car panoramas, geoforest cruises, and serene beach days."
        ),
        "highlights": [
            "2 nights in UNESCO George Town + 2 nights at a Langkawi beachfront resort",
            "Seamless inter-island flight or ferry transfer coordination",
            "Penang Hill Funicular + George Town Heritage Walk",
            "Langkawi SkyCab, Sky Bridge & Kilim Mangrove Boat Safari",
            "Ideal pace for families and couples seeking culture and beach in one trip",
        ],
        "inclusions": [
            "4 nights 4-star accommodation (2 nights Penang, 2 nights Langkawi) with daily breakfast",
            "All airport/jetty transfers in both Penang and Langkawi",
            "Guided George Town walking tour & Penang Hill Funicular ticket",
            "Langkawi SkyCab Express ticket & Kilim Mangrove tour with lunch",
        ],
        "exclusions": [
            "Flights into Penang and out of Langkawi (inter-island connection arranged on request)",
            "Personal expenses and unscheduled meals",
            "Travel insurance",
        ],
        "accommodation_details": (
            "2 nights at George Town Heritage Boutique Hotel (Penang) + 2 nights at Cenang Beachfront Resort (Langkawi)."
        ),
        "transportation_details": (
            "Private air-conditioned MPV in both islands plus licensed tour boats in Langkawi."
        ),
        "important_info": (
            "Suitable for all ages. Family connecting rooms and child-friendly meal options can be requested "
            "in the special requests box at checkout."
        ),
        "is_published": True,
        "is_featured": False,
        "is_recommended": True,
        "itinerary": [
            {
                "day_number": 1,
                "title": "Penang Arrival & George Town Heritage",
                "summary": "Check into George Town and explore murals, Clan Jetties, and night hawkers.",
                "image_url": "/img/region/penang.jpg",
                "meals": "Welcome Drink",
                "transport": "Private Transfer & Walking Tour",
                "activities": [
                    {"time": "13:00", "title": "Arrival & Check-in", "description": "Private transfer from Penang Airport to George Town.", "duration": "1 hr"},
                    {"time": "15:30", "title": "George Town Murals & Chew Jetty", "description": "Guided stroll through historic Armenian Street and waterfront stilt houses.", "duration": "2 hrs 30 mins"},
                ],
                "optional_activities": [],
            },
            {
                "day_number": 2,
                "title": "Penang Hill & Kek Lok Si Temple",
                "summary": "Cool highland breezes, hilltop temple architecture, and Gurney Drive dining.",
                "image_url": "/img/region/penang.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private MPV & Funicular",
                "activities": [
                    {"time": "09:00", "title": "Penang Hill & Kek Lok Si", "description": "Funicular ascent and guided exploration of Penang's landmark hilltop temple.", "duration": "4 hrs"},
                    {"time": "18:30", "title": "Gurney Drive Evening", "description": "Free evening to enjoy Penang's famed coastal food promenade.", "duration": "2 hrs"},
                ],
                "optional_activities": [],
            },
            {
                "day_number": 3,
                "title": "Transfer to Langkawi & Beachfront Relaxation",
                "summary": "Hop over to Langkawi and settle into your beachfront resort at Pantai Cenang.",
                "image_url": "/img/region/langkawi.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private Airport Transfers",
                "activities": [
                    {"time": "10:30", "title": "Inter-Island Transfer to Langkawi", "description": "Transfer to Penang Airport and connect to Langkawi.", "duration": "3 hrs"},
                    {"time": "15:30", "title": "Pantai Cenang Beach Afternoon", "description": "Unwind by the sea and enjoy a relaxing resort sunset.", "duration": "3 hrs"},
                ],
                "optional_activities": [],
            },
            {
                "day_number": 4,
                "title": "SkyCab, Sky Bridge & Kilim Mangrove Safari",
                "summary": "Experience Langkawi's sky-high views and UNESCO mangrove waterways in one thrilling day.",
                "image_url": "/img/region/langkawi.jpg",
                "meals": "Breakfast & Floating Restaurant Lunch",
                "transport": "Private MPV, Cable Car & Safari Boat",
                "activities": [
                    {"time": "09:00", "title": "Langkawi SkyCab & Sky Bridge", "description": "Panoramic cable car ride over Gunung Mat Chincang.", "duration": "2 hrs 30 mins"},
                    {"time": "13:00", "title": "Kilim Geoforest Park Boat Safari", "description": "Limestone cliffs, bat cave, eagle sanctuary, and floating lunch.", "duration": "3 hrs 30 mins"},
                ],
                "optional_activities": [],
            },
            {
                "day_number": 5,
                "title": "Duty-Free Shopping & Departure",
                "summary": "Leisurely breakfast, Kuah duty-free stop, and airport transfer.",
                "image_url": "/img/region/langkawi.jpg",
                "meals": "Hotel Breakfast",
                "transport": "Private Airport Transfer",
                "activities": [
                    {"time": "09:30", "title": "Eagle Square & Kuah Duty-Free", "description": "Quick landmark visit and souvenir shopping before departure.", "duration": "2 hrs"},
                    {"time": "12:30", "title": "Airport Departure Transfer", "description": "Transfer to Langkawi International Airport.", "duration": "1 hr"},
                ],
                "optional_activities": [],
            },
        ],
    },
]


PROMOS_DATA = [
    {
        "code": "WELCOME10",
        "description": "10% off your first PackMY booking (up to RM 200 discount)",
        "discount_type": "percent",
        "discount_value": 10.0,
        "min_spend": 400.0,
        "max_discount": 200.0,
    },
    {
        "code": "MALAYSIA80",
        "description": "Flat RM 80 off any booking above RM 1,000",
        "discount_type": "fixed",
        "discount_value": 80.0,
        "min_spend": 1000.0,
        "max_discount": 80.0,
    },
]


def _build_extra_package(
    slug, title, subtitle, destination, category, days, price, promo,
    hero, desc, highlights, inclusions, exclusions, acc, trans, info,
    featured=False, recommended=False, day_specs=None
):
    nights = max(1, days - 1)
    itinerary = []
    for idx, spec in enumerate(day_specs or [], start=1):
        d_title, d_summary, d_meals, d_trans, acts, opts = spec
        itinerary.append({
            "day_number": idx,
            "title": d_title,
            "summary": d_summary,
            "image_url": hero,
            "meals": d_meals,
            "transport": d_trans,
            "activities": [
                {"time": t, "title": at, "description": ad, "duration": dur}
                for (t, at, ad, dur) in acts
            ],
            "optional_activities": [
                {"title": ot, "description": od, "price": op}
                for (ot, od, op) in (opts or [])
            ],
        })
    return {
        "slug": slug,
        "title": title,
        "subtitle": subtitle,
        "destination": destination,
        "category": category,
        "duration_days": days,
        "duration_nights": nights,
        "price_per_person": float(price),
        "promo_price": float(promo) if promo else None,
        "capacity": 20,
        "hero_image": hero,
        "gallery": [hero, "/img/bg.jpg"],
        "description": desc,
        "highlights": highlights,
        "inclusions": inclusions,
        "exclusions": exclusions,
        "accommodation_details": acc,
        "transportation_details": trans,
        "important_info": info,
        "is_published": True,
        "is_featured": featured,
        "is_recommended": recommended,
        "itinerary": itinerary,
    }


EXTRA_PACKAGES_DATA = [
    # ---- ISLAND & BEACH (5 unique islands + Langkawi = 6) ----
    _build_extra_package(
        "perhentian-islands-coral-snorkelling-escape",
        "Perhentian Islands Coral & Snorkelling Escape",
        "3-day tropical island retreat with crystal turquoise bays, turtle snorkelling, and beach chalets",
        "Perhentian Islands", "Island & Beach", 3, 890, 790, "/img/packages/perhentian.jpg",
        "Escape to Terengganu's famed twin coral islands. Snorkel alongside wild sea turtles at Turtle Bay, kayak over glowing turquoise reefs, and unwind on powdery white sand at Long Beach.",
        ["Full-day 5-point coral & turtle snorkelling boat trip", "Return speedboat transfers from Kuala Besut Jetty", "2 nights beachfront island chalet with daily breakfast"],
        ["2 nights beachfront chalet accommodation with breakfast", "Return speedboat from Kuala Besut Jetty", "Guided 5-point snorkelling trip with mask, fins & life jacket", "Marine Park conservation fee"],
        ["Transport to Kuala Besut Jetty", "Lunches, dinners, and scuba diving add-ons"],
        "2 nights at Perhentian Coral Bay Beachfront Resort with sea-view veranda.",
        "Return licensed island speedboats from Kuala Besut Jetty.",
        "Best visited March–October; bring reef-safe sunscreen and a dry bag.",
        featured=True, recommended=True,
        day_specs=[
            ("Jetty Crossing & Beachfront Sunset", "Speedboat across turquoise water to Perhentian Island.", "Welcome Drink", "Speedboat Transfer", [
                ("11:00", "Kuala Besut to Perhentian Speedboat", "35-minute scenic sea crossing to your island resort.", "1 hr"),
                ("15:00", "Coral Bay Swim & Sunset", "Relax on powdery white sand and watch golden hour.", "3 hrs"),
            ], []),
            ("Turtle Bay & Shark Point Snorkelling", "Explore five vibrant coral garden stops by boat.", "Hotel Breakfast", "Snorkelling Boat", [
                ("09:30", "Turtle Bay & Coral Garden", "Swim beside green sea turtles and colourful reef fish.", "3 hrs"),
                ("14:00", "Romantic Beach & Windmill Viewpoint", "Afternoon cove swim and panoramic coastal hike.", "2 hrs 30 mins"),
            ], [("Sunset Kayak Rental", "1-hour clear-water sea kayaking along Coral Bay.", 55.0)]),
            ("Morning Swim & Return to Mainland", "Final dip in the South China Sea before departure.", "Hotel Breakfast", "Speedboat Transfer", [
                ("09:30", "Check-out & Return Boat to Kuala Besut", "Speedboat crossing back to mainland jetty.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "redang-island-lagoon-beach-resort",
        "Redang Island Marine Park & Lagoon Retreat",
        "3-day full-board island getaway at Pasir Panjang with Marine Park snorkelling and white sands",
        "Redang Island", "Island & Beach", 3, 1080, 950, "/img/packages/redang.jpg",
        "Experience Pulau Redang's postcard-perfect white sands and crystal-clear lagoons. Enjoy guided snorkelling at Redang Marine Park Centre and relaxed beachfront resort living.",
        ["Guided Redang Marine Park & open-sea coral snorkelling", "2 nights Pasir Panjang beachfront resort stay", "Return ferry transfers from Shahbandar / Merang Jetty"],
        ["2 nights 4-star beachfront resort with daily breakfast & 1 BBQ dinner", "Return jetty ferry transfers", "2 guided snorkelling excursions with equipment"],
        ["Flights or coach to Kuala Terengganu", "Marine park fee (RM 5 Malaysian / RM 30 non-Malaysian)"],
        "2 nights at Redang Pasir Panjang Lagoon Resort (4-star).",
        "High-speed ferry from Merang Jetty and resort snorkelling boats.",
        "Pack swimwear, UV rash guard, and waterproof camera.",
        recommended=True,
        day_specs=[
            ("Ferry Arrival & Pasir Panjang Lagoon", "Arrive on Redang's longest white-sand bay.", "Welcome Drink", "Fast Ferry", [
                ("11:30", "Resort Check-in & Lagoon Swim", "Settle into your beachfront chalet.", "2 hrs"),
                ("15:30", "First Open-Sea Snorkelling Trip", "Explore shallow coral gardens off the headland.", "2 hrs"),
            ], []),
            ("Redang Marine Park & Beach BBQ", "Full marine park discovery followed by seaside BBQ.", "Breakfast & Beach BBQ Dinner", "Snorkelling Boat", [
                ("09:30", "Pulau Pinang Marine Park Centre", "Feed tropical reef fish in crystal-clear waters.", "3 hrs"),
                ("19:00", "Seaside BBQ Dinner", "Grilled seafood under starlit tropical skies.", "2 hrs"),
            ], []),
            ("Sunrise Walk & Return Ferry", "Morning beach stroll before ferry back to mainland.", "Hotel Breakfast", "Fast Ferry", [
                ("09:00", "Check-out & Return Ferry", "Ferry transfer back to Merang Jetty.", "1 hr 30 mins"),
            ], []),
        ],
    ),
    _build_extra_package(
        "tioman-island-rainforest-reef-escape",
        "Tioman Island Rainforest & Coral Reef Escape",
        "4-day Pahang island adventure blending volcanic jungle peaks, waterfalls, and coral snorkelling",
        "Tioman Island", "Island & Beach", 4, 1260, None, "/img/packages/tioman.jpg",
        "Discover Pulau Tioman's dramatic emerald peaks and tranquil bays. Snorkel Renggis Island's coral gardens, hike to Asah Waterfall, and enjoy duty-free coastal village charm.",
        ["Renggis Island & Coral Island snorkelling safari", "Guided rainforest walk to Asah Waterfall", "3 nights palm-fringed beachfront resort with breakfast", "Return Mersing / Tanjung Gemok ferry transfers"],
        ["3 nights beachfront resort with daily breakfast", "Return ferry tickets", "Full-day island snorkelling tour with gear", "Guided waterfall visit"],
        ["Transport to Mersing Jetty", "Unscheduled meals and dive courses"],
        "3 nights at Tioman Tekek / Salang Beachfront Resort (4-star).",
        "Fast ferry from Mersing Jetty and island tour speedboats.",
        "Ferry departure times depend on tides; exact boarding times confirmed 48 hours prior.",
        day_specs=[
            ("Ferry Crossing & Tekek Sunset", "Arrive beneath Tioman's twin volcanic peaks.", "Welcome Drink", "Fast Ferry", [
                ("13:00", "Resort Check-in & Beach Leisure", "Unwind along calm clear shallows.", "3 hrs"),
            ], []),
            ("Renggis & Coral Island Snorkelling", "Full-day reef hopping around Tioman's best marine sites.", "Hotel Breakfast", "Snorkelling Boat", [
                ("09:00", "Renggis Island & Marine Park", "Spot reef sharks, sea turtles, and staghorn corals.", "4 hrs 30 mins"),
            ], []),
            ("Asah Waterfall & Duty-Free Village", "Cool jungle waterfall dip and relaxed island afternoon.", "Hotel Breakfast", "Island Boat & 4x4", [
                ("09:30", "Mukut & Asah Waterfall", "Short rainforest walk to a cascading island waterfall.", "3 hrs"),
                ("15:00", "Sunset Beachfront Leisure", "Free afternoon to swim or kayak.", "2 hrs 30 mins"),
            ], []),
            ("Return Ferry to Mainland", "Final island breakfast before ferry back to Mersing.", "Hotel Breakfast", "Fast Ferry", [
                ("09:30", "Check-out & Return Ferry", "Cross back to mainland jetty.", "2 hrs"),
            ], []),
        ],
    ),
    _build_extra_package(
        "semporna-mabul-overwater-paradise",
        "Semporna, Mabul & Bohey Dulang Overwater Escape",
        "5-day Sabah coral paradise with Bohey Dulang crater hike, Mabul water bungalows, and Sipadan-zone reefs",
        "Semporna", "Island & Beach", 5, 1790, 1590, "/img/packages/semporna.jpg",
        "Journey to Malaysia's world-renowned Coral Triangle in Sabah. Stay over glowing turquoise reefs, hike Bohey Dulang's volcanic rim for panoramic lagoon views, and snorkel Mabul and Mataking.",
        ["Bohey Dulang volcanic island ridge hike & Tun Sakaran Marine Park", "Mabul & Kapalai crystal reef snorkelling excursion", "Mataking & Timba-Timba sandbar island hopping", "4 nights mix of Semporna waterfront & overwater chalet stay"],
        ["4 nights accommodation (2 Semporna + 2 Mabul water chalet) with daily breakfast", "Return Tawau Airport private transfers", "3 full-day marine park island hopping & snorkelling tours with lunches", "Snorkel gear & conservation fees"],
        ["Flights to Tawau Airport", "Sipadan diving permit (available separately for certified divers)"],
        "2 nights Semporna Waterfront Hotel + 2 nights Mabul Overwater Chalet.",
        "Private Tawau Airport transfer and twin-engine marine speedboats.",
        "Covered hiking shoes are mandatory for the Bohey Dulang peak trail.",
        featured=True,
        day_specs=[
            ("Tawau Arrival & Semporna Waterfront", "Transfer from Tawau Airport to Semporna town.", "Welcome Drink", "Private Airport Transfer", [
                ("14:00", "Arrival & Check-in", "75-minute scenic drive from Tawau to Semporna.", "1 hr 30 mins"),
                ("18:30", "Waterfront Seafood Evening", "Explore Semporna's lively coastal seafood jetty.", "2 hrs"),
            ], []),
            ("Bohey Dulang Crater & Mantabuan Island", "Hike 353m above a turquoise volcanic lagoon.", "Breakfast & Island Lunch", "Marine Speedboat", [
                ("08:30", "Bohey Dulang Peak Hike", "Sweeping panoramic view of Tun Sakaran Marine Park.", "3 hrs"),
                ("13:00", "Mantabuan & Sibuan Sandbar", "Snorkel pristine reefs and walk palm-lined sandbars.", "3 hrs"),
            ], []),
            ("Transfer to Mabul Overwater Chalet", "Check into your wooden bungalow perched above clear coral water.", "Breakfast & Resort Dinner", "Speedboat", [
                ("09:00", "Boat to Mabul Island", "Check into your overwater water chalet.", "1 hr 30 mins"),
                ("14:00", "Mabul & Kapalai Reef Snorkelling", "Swim over sea turtles and vibrant coral walls.", "3 hrs"),
            ], []),
            ("Mataking & Timba-Timba Island Hopping", "Walk the dramatic tidal sandbar connecting emerald islands.", "Breakfast & Island Lunch", "Speedboat", [
                ("09:00", "Mataking & Timba-Timba Excursion", "Snorkel crystal lagoons and spot blue-spotted rays.", "5 hrs"),
            ], []),
            ("Return to Semporna & Tawau Airport", "Morning sunrise over the reef before airport transfer.", "Hotel Breakfast", "Speedboat & Private Van", [
                ("09:00", "Boat to Semporna & Airport Transfer", "Return to mainland and transfer to Tawau Airport.", "2 hrs 30 mins"),
            ], []),
        ],
    ),
    _build_extra_package(
        "pangkor-island-sunset-cove-weekend",
        "Pangkor Island Sunset Cove & Dutch Fort Weekend",
        "2-day budget Perak island break with Teluk Nipah beaches, pink vans, and historic Dutch Fort",
        "Pangkor Island", "Island & Beach", 2, 440, 390, "/img/packages/pangkor.jpg",
        "A relaxed, budget-friendly 2-day island getaway off Perak's coast. Ride Pangkor's iconic pink island vans, visit the 17th-century Dutch Fort, and watch hornbills swoop over Teluk Nipah at sunset.",
        ["Teluk Nipah beachfront stay & sunset hornbill watching", "Half-day Pangkor Island heritage tour (Dutch Fort & Fu Lin Kong Temple)", "Return Lumut / Marina Island ferry tickets"],
        ["1 night Teluk Nipah beach resort with breakfast", "Return ferry tickets", "Half-day pink van island tour"],
        ["Transport to Lumut Jetty", "Snorkelling boat rental and dinners"],
        "1 night at Teluk Nipah Beachfront Resort (3.5-star).",
        "Fast ferry from Marina Island Jetty and local pink van tour.",
        "Pangkor is a duty-free island; bring comfortable sandals for beach coves.",
        day_specs=[
            ("Ferry Arrival & Island Heritage Loop", "Explore Dutch Fort, Batu Bersurat, and Teluk Nipah beach.", "Welcome Drink", "Ferry & Pink Van", [
                ("12:00", "Ferry to Pangkor & Check-in", "Quick 15-minute ferry crossing from Marina Island.", "1 hr"),
                ("14:30", "Dutch Fort & Fu Lin Kong Temple", "Guided heritage circuit around the island.", "2 hrs 30 mins"),
                ("18:00", "Teluk Nipah Sunset & Hornbills", "Watch wild oriental pied hornbills gather by the beach.", "1 hr 30 mins"),
            ], []),
            ("Coral Beach Morning & Departure", "Quiet morning swim at Coral Beach before ferry home.", "Hotel Breakfast", "Ferry Transfer", [
                ("09:00", "Coral Beach Leisure & Return Ferry", "Relaxed swim and check-out.", "3 hrs"),
            ], []),
        ],
    ),

    # ---- NATURE & ADVENTURE (5 unique destinations + Kota Kinabalu = 6) ----
    _build_extra_package(
        "cameron-highlands-tea-valleys-mossy-forest",
        "Cameron Highlands Tea Valleys & Mossy Forest Escape",
        "3-day cool mountain retreat across BOH Tea Plantations, Mossy Forest boardwalk, and strawberry farms",
        "Cameron Highlands", "Nature & Adventure", 3, 680, 590, "/img/packages/cameron-highlands.jpg",
        "Breathe crisp 18°C mountain air in Pahang's famous hill station. Wander through rolling emerald tea estates, explore the cloud-wrapped Mossy Forest by 4x4, and enjoy warm scones overlooking the valley.",
        ["Half-day 4x4 Mossy Forest & BOH Sungai Palas Tea Estate expedition", "Strawberry farm picking, Lavender Garden & Cactus Valley", "Highland steamboat dinner & English cream tea", "2 nights colonial-style highland hotel with breakfast"],
        ["2 nights 4-star Tanah Rata highland hotel with daily breakfast", "Half-day 4x4 guided Mossy Forest & BOH Tea tour", "Admission to Lavender Garden & Time Tunnel Museum"],
        ["Intercity transport to Cameron Highlands", "Unscheduled lunches and dinners"],
        "2 nights at Tanah Rata Heritage Highland Resort (4-star).",
        "Licensed 4x4 Land Rover for Mossy Forest and local shuttle for farm stops.",
        "Temperatures drop to 15°C at night; bring a sweater and gripped shoes.",
        featured=True, recommended=True,
        day_specs=[
            ("Highland Arrival & Cream Tea", "Arrive in Tanah Rata and enjoy afternoon scones with highland tea.", "English Cream Tea", "Self / Local Shuttle", [
                ("14:00", "Check-in & Tanah Rata Stroll", "Settle into cool mountain breezes.", "1 hr 30 mins"),
                ("16:00", "Bharat Tea Valley Viewpoint", "Freshly brewed tea overlooking emerald slopes.", "2 hrs"),
            ], []),
            ("Mossy Forest 4x4 & BOH Sungai Palas", "Ascend Gunung Brinchang into ancient cloud forest.", "Hotel Breakfast", "4x4 Land Rover", [
                ("08:30", "Mossy Forest Cloud Walk", "Guided boardwalk through pitcher plants and mossy oaks.", "2 hrs 30 mins"),
                ("11:30", "BOH Sungai Palas Tea Centre", "Factory tour and panoramic glass-deck cafe.", "2 hrs"),
                ("15:00", "Lavender Garden & Strawberry Farm", "Pick fresh highland strawberries.", "2 hrs"),
            ], []),
            ("Kea Farm Market & Departure", "Browse fresh highland produce before descending.", "Hotel Breakfast", "Local Shuttle", [
                ("09:30", "Kea Farm Morning Market", "Pick up sweet corn, honey, and tea leaves.", "1 hr 30 mins"),
                ("12:00", "Check-out & Departure", "Onward journey.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "taman-negara-ancient-rainforest-safari",
        "Taman Negara 130-Million-Year Rainforest Safari",
        "3-day eco-expedition with canopy walkways, night jungle walk, rapid shooting, and Orang Asli village",
        "Taman Negara", "Nature & Adventure", 3, 840, None, "/img/packages/taman-negara.jpg",
        "Step into one of the world's oldest tropical rainforests in Pahang. Cruise upriver by wooden longboat, walk through towering jungle canopies, spot nocturnal wildlife, and visit a Batek village.",
        ["Guided night jungle walk with licensed rainforest ranger", "Teresek Hill jungle trek & elevated canopy views", "Tembeling River rapid shooting & Batek Orang Asli village visit", "2 nights eco-lodge chalet along the Tembeling River"],
        ["2 nights rainforest eco-resort with daily breakfast", "Licensed nature guide for all 3 excursions", "Wooden longboat rapid shooting & village visit", "National Park entry & camera permits"],
        ["Transport to Kuala Tahan Jetty", "Lunches and floating-restaurant dinners"],
        "2 nights at Kuala Tahan Rainforest Eco-Resort (3.5-star).",
        "Traditional wooden longboats along the Tembeling and Tahan rivers.",
        "Bring headlamp, insect repellent, quick-dry clothes, and leech socks.",
        day_specs=[
            ("Arrival & Night Jungle Walk", "Cross the river to Kuala Tahan and hear the rainforest come alive at dusk.", "Welcome Drink", "River Boat", [
                ("14:00", "Eco-Resort Check-in", "Settle into your timber chalet.", "2 hrs"),
                ("20:00", "Guided Night Jungle Walk", "Spot glowing fungi, stick insects, and nocturnal mammals.", "2 hrs"),
            ], []),
            ("Teresek Hill Trek, Rapid Shooting & Orang Asli", "Full-day rainforest and river adventure.", "Hotel Breakfast", "Longboat & Guided Trek", [
                ("09:00", "Bukit Teresek Rainforest Hike", "Walk beneath giant tualang trees to Gunung Tahan viewpoint.", "3 hrs"),
                ("14:30", "Rapid Shooting & Batek Village", "Splash through seven river rapids and learn fire-making skills.", "3 hrs"),
            ], []),
            ("Morning Mist & Departure", "Listen to hornbills at breakfast before heading home.", "Hotel Breakfast", "River Crossing", [
                ("09:30", "Check-out & Kuala Tahan Jetty", "Depart Taman Negara.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "frasers-hill-colonial-birding-retreat",
        "Fraser's Hill Colonial Mist & Pine Forest Retreat",
        "2-day peaceful mountain hideaway with Tudor architecture, pine trails, and birdwatching",
        "Fraser's Hill", "Nature & Adventure", 2, 450, None, "/img/packages/frasers-hill.jpg",
        "Unwind in Pahang's quietest colonial hill station. Stroll past stone clock towers, hike shaded mossy forest trails, paddle on Allan's Water, and enjoy cool mist away from city crowds.",
        ["Guided morning birdwatching & Bishop Trail forest walk", "Colonial clock tower, Tudor cottages & Allan's Water", "1 night cozy highland boutique lodge with breakfast"],
        ["1 night highland Tudor-style hotel with breakfast", "Guided morning nature & birding walk", "Afternoon highland tea voucher"],
        ["Transport to Fraser's Hill", "Meals not mentioned"],
        "1 night at Fraser's Hill Heritage Highland Lodge (3.5-star).",
        "Walkable hilltop village with winding mountain road access.",
        "Binoculars and light windbreaker recommended for morning birdwatching.",
        day_specs=[
            ("Hilltop Arrival & Colonial Village", "Explore the iconic clock tower and misty pine lanes.", "Highland Afternoon Tea", "Walkable Village", [
                ("14:00", "Check-in & Clock Tower Square", "Photograph stone cottages and flower gardens.", "2 hrs"),
                ("16:30", "Allan's Water & Sunset Pine Walk", "Peaceful lakeside walk in cool mist.", "1 hr 30 mins"),
            ], []),
            ("Bishop Trail Birding & Departure", "Spot rare highland birds before heading down the mountain.", "Hotel Breakfast", "Guided Trail Walk", [
                ("07:30", "Guided Birdwatching & Bishop Trail", "Discover over 250 migratory and resident mountain bird species.", "2 hrs 30 mins"),
                ("11:30", "Check-out & Departure", "Scenic drive down from the highlands.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "kundasang-mount-kinabalu-dairy-highlands",
        "Kundasang Mount Kinabalu & Dairy Highlands Escape",
        "3-day Sabah mountain getaway featuring Desa Dairy Farm, Kinabalu Park, and sunrise mountain cabins",
        "Kundasang", "Nature & Adventure", 3, 920, 820, "/img/packages/kundasang.jpg",
        "Wake up directly facing the dramatic granite peaks of Mount Kinabalu. Visit Sabah's scenic alpine dairy pastures, walk UNESCO mountain botanical gardens, and tour Kundasang War Memorial.",
        ["2 nights mountain-view cabin stay in Kundasang", "Desa Dairy Farm visit with fresh milk & gelato tasting", "UNESCO Kinabalu Park botanical garden & Kundasang War Memorial", "Sosodikon Hill sunrise viewpoint"],
        ["2 nights Kundasang mountain-view resort with daily breakfast", "Return KKIA / Kota Kinabalu private highland transfers", "Admission to Desa Dairy Farm, Kinabalu Park & War Memorial"],
        ["Flights to Kota Kinabalu", "Mount Kinabalu summit climb permit"],
        "2 nights at Kundasang Alpine View Resort (4-star) facing Mount Kinabalu.",
        "Private highland-capable MPV from Kota Kinabalu.",
        "Clear mountain views are best between 06:00 and 09:00 before clouds roll in.",
        day_specs=[
            ("Scenic Drive & Kundasang War Memorial", "Ascend the Crocker Range with a stop at Nabalu craft market.", "Welcome Hot Tea", "Private Highland MPV", [
                ("10:00", "Nabalu Market & Mountain Drive", "Sample local highland fruits and view the valley.", "2 hrs 30 mins"),
                ("14:30", "Kundasang War Memorial & Check-in", "Walk four tranquil memorial gardens.", "2 hrs"),
            ], []),
            ("Sosodikon Sunrise, Desa Dairy Farm & Kinabalu Park", "Iconic alpine views and UNESCO mountain forest.", "Hotel Breakfast", "Private Highland MPV", [
                ("06:30", "Sosodikon Hill Sunrise", "Short 15-minute hike for sweeping Mount Kinabalu views.", "1 hr 30 mins"),
                ("09:00", "Desa Dairy Farm", "Feed calves and taste fresh highland gelato.", "2 hrs"),
                ("13:00", "Kinabalu Park Botanical Garden", "Guided walk among rare montane orchids.", "2 hrs 30 mins"),
            ], []),
            ("Ranau Tea Valley & Return Transfer", "Morning mountain air before descending to Kota Kinabalu.", "Hotel Breakfast", "Private Highland MPV", [
                ("09:00", "Check-out & Return to Kota Kinabalu", "Transfer back to KKIA or city hotel.", "2 hrs 30 mins"),
            ], []),
        ],
    ),
    _build_extra_package(
        "miri-mulu-niah-borneo-caves-expedition",
        "Miri, Niah Caves & Lambir Hills Borneo Expedition",
        "5-day northern Sarawak adventure through ancient Niah Great Cave, Lambir waterfalls, and Canada Hill",
        "Miri", "Nature & Adventure", 5, 1490, 1320, "/img/packages/miri.jpg",
        "Explore Sarawak's northern gateway of Miri—home to 40,000-year-old archaeological caverns at Niah National Park, emerald jungle waterfalls at Lambir Hills, and sunset views over the South China Sea.",
        ["Full-day guided expedition to Niah National Park & Painted Cave", "Lambir Hills National Park waterfall rainforest trek", "Tusan Cliff coastal viewpoint & Canada Hill sunset", "4 nights 4-star Miri waterfront hotel with daily breakfast"],
        ["4 nights 4-star Miri city/waterfront hotel with daily breakfast", "Return Miri Airport private transfers", "Guided Niah Caves & Lambir Hills day tours with park permits & lunches"],
        ["Flights to Miri", "Dinners and optional Mulu flight extension"],
        "4 nights at Miri Marina Waterfront Hotel (4-star).",
        "Private air-conditioned MPV and Niah river ferry.",
        "Bring a torchlight and non-slip shoes for the Niah Cave boardwalk.",
        day_specs=[
            ("Miri Arrival & Canada Hill Sunset", "Arrive in Miri and visit the Grand Old Lady oil well.", "Welcome Drink", "Private Airport Transfer", [
                ("14:00", "Check-in & Canada Hill", "Panoramic sunset over Miri and the coastline.", "2 hrs 30 mins"),
            ], []),
            ("Niah National Park & Great Cave", "Walk 3km of raised rainforest boardwalk into massive limestone caverns.", "Breakfast & Local Lunch", "Private MPV & Boat", [
                ("08:00", "Niah Great Cave & Painted Cave", "Explore ancient prehistoric rock art and swiftlet caves.", "6 hrs"),
            ], []),
            ("Lambir Hills Waterfalls Trek", "Hike through one of the world's most biodiverse rainforests.", "Breakfast & Packed Lunch", "Private MPV", [
                ("08:30", "Lambir Hills Latak & Nibong Waterfalls", "Swim in cool jungle waterfall pools.", "5 hrs"),
            ], []),
            ("Tusan Cliff, Tamu Muhibbah & Coco Cabana", "Discover coastal cliffs and lively Sarawakian markets.", "Hotel Breakfast", "Private MPV", [
                ("09:30", "Tamu Muhibbah Market & Handicraft Centre", "Taste local Sarawakian layer cake and produce.", "2 hrs 30 mins"),
                ("16:30", "Tusan Beach & Coco Cabana Sunset", "Seaside breeze and waterfront dining.", "2 hrs 30 mins"),
            ], []),
            ("Miri Departure", "Leisurely breakfast before airport transfer.", "Hotel Breakfast", "Private Airport Transfer", [
                ("10:00", "Check-out & Miri Airport Transfer", "Transfer to Miri Airport.", "45 mins"),
            ], []),
        ],
    ),

    # ---- CULTURAL & HERITAGE (4 unique destinations + Penang + Melaka = 6) ----
    _build_extra_package(
        "ipoh-heritage-concubine-lane-white-coffee",
        "Ipoh Heritage, Concubine Lane & Limestone Caves",
        "2-day Perak heritage break featuring Old Town murals, Kek Lok Tong cave temple, and famous white coffee",
        "Ipoh", "Cultural & Heritage", 2, 470, 410, "/img/packages/ipoh.jpg",
        "Fall in love with Ipoh's laid-back colonial charm and dramatic limestone backdrop. Wander lantern-lit Concubine Lane, sip authentic Ipoh white coffee, and step inside tranquil cavern temples.",
        ["Guided Ipoh Old Town Heritage Trail & Concubine Lane", "Kek Lok Tong & Sam Poh Tong limestone cave temples", "Traditional Ipoh white coffee & dim sum morning tasting", "1 night boutique heritage hotel in Old Town"],
        ["1 night Ipoh Old Town boutique hotel with breakfast", "Guided heritage walk & cave temple transfers", "Traditional white coffee & local pastry tasting"],
        ["ETS train or transport to Ipoh", "Personal meals and shopping"],
        "1 night at Ipoh Old Town Boutique Heritage Hotel (4-star).",
        "Walkable Old Town core plus local shuttle to limestone cave temples.",
        "Easily accessible via ETS train from Kuala Lumpur Sentral (2.5 hours).",
        recommended=True,
        day_specs=[
            ("Old Town Heritage, Concubine Lane & Murals", "Explore tin-mining mansions, street art, and hipster cafes.", "White Coffee Tasting", "Guided Walking Tour", [
                ("13:00", "Check-in & Concubine Lane", "Browse heritage shophouses and local desserts.", "2 hrs 30 mins"),
                ("16:00", "Ipoh Railway Station & Birch Memorial", "Colonial landmarks and Ernest Zacharevic murals.", "2 hrs"),
            ], []),
            ("Kek Lok Tong Cave Temple & Departure", "Admire serene limestone caverns and zen gardens before heading home.", "Hotel Breakfast", "Local Shuttle", [
                ("09:00", "Kek Lok Tong & Mirror Lake (Tasik Cermin)", "Walk through limestone tunnels into hidden emerald valleys.", "2 hrs 30 mins"),
                ("12:30", "Check-out & Departure", "Onward journey.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "kuching-sarawak-river-cultural-village",
        "Kuching Waterfront, Bako & Sarawak Cultural Heritage",
        "5-day Sarawak capital journey combining Sarawak Cultural Village, Bako National Park, and river cruises",
        "Kuching", "Cultural & Heritage", 5, 1240, 1090, "/img/packages/kuching.jpg",
        "Discover Borneo's most charming riverside city. Experience seven indigenous Sarawakian cultures at Santubong, spot wild proboscis monkeys at Bako National Park, and cruise the Sarawak River at sunset.",
        ["Sarawak Cultural Village living museum & cultural show", "Bako National Park coastal rainforest & proboscis monkey trek", "Semenggoh Wildlife Centre orangutan feeding visit", "Sarawak River sunset cruise & Carpenter Street heritage walk"],
        ["4 nights 4-star Kuching Waterfront hotel with daily breakfast", "Return Kuching Airport private transfers", "Admissions & guided tours to Sarawak Cultural Village, Semenggoh & Bako", "Sarawak River sunset cruise ticket"],
        ["Flights to Kuching", "Unscheduled dinners and personal shopping"],
        "4 nights at Kuching Waterfront Heritage Hotel (4-star).",
        "Private air-conditioned MPV and licensed park boats.",
        "Semenggoh orangutans are semi-wild; morning feeding session offers best sighting chances.",
        featured=True,
        day_specs=[
            ("Arrival & Sarawak River Sunset Cruise", "Check in along the waterfront and cruise past Astana and DUN.", "Welcome Drink", "Private Transfer & River Boat", [
                ("14:00", "Check-in & Darul Hana Bridge", "Stroll Kuching Waterfront promenade.", "2 hrs"),
                ("17:30", "Sarawak River Sunset Cruise", "90-minute twilight cruise with traditional sape music.", "1 hr 30 mins"),
            ], []),
            ("Semenggoh Orangutans & Borneo Cultures Museum", "Meet rehabilitated orangutans and tour Southeast Asia's newest museum.", "Hotel Breakfast", "Private MPV", [
                ("08:30", "Semenggoh Wildlife Centre", "Observe semi-wild Bornean orangutans in rainforest habitat.", "2 hrs 30 mins"),
                ("14:00", "Borneo Cultures Museum", "Explore five floors of Sarawakian art and archaeology.", "2 hrs 30 mins"),
            ], []),
            ("Bako National Park Sea Stacks & Wildlife", "Boat into coastal mangroves to spot proboscis monkeys.", "Breakfast & Park Lunch", "Private MPV & Boat", [
                ("08:00", "Bako National Park Day Trip", "Guided rainforest trails and dramatic sea-stack views.", "6 hrs"),
            ], []),
            ("Sarawak Cultural Village & Damai Beach", "Tour seven traditional ethnic longhouses at the foot of Mount Santubong.", "Hotel Breakfast", "Private MPV", [
                ("09:00", "Sarawak Cultural Village", "Interactive heritage homes and live theatre showcase.", "4 hrs"),
                ("14:30", "Damai Beach & Carpenter Street", "Coastal relaxation followed by evening Sarawak laksa.", "3 hrs"),
            ], []),
            ("Kek Lapis Shopping & Departure", "Sample colourful Sarawak layer cakes before your flight.", "Hotel Breakfast", "Private Airport Transfer", [
                ("09:30", "Main Bazaar & Kek Lapis Boat Crossing", "Pick up Sarawak pepper and layer cake.", "2 hrs"),
                ("12:30", "Kuching Airport Transfer", "Transfer to airport.", "45 mins"),
            ], []),
        ],
    ),
    _build_extra_package(
        "taiping-lake-gardens-heritage-trail",
        "Taiping Lake Gardens & Perak Heritage Escape",
        "2-day tranquil town getaway under arching rain trees, Perak Museum, and Bukit Larut foothills",
        "Taiping", "Cultural & Heritage", 2, 430, None, "/img/packages/taiping.jpg",
        "Step into Malaysia's 'Town of Everlasting Peace'. Cycle beneath 130-year-old rain trees at Taiping Lake Gardens, explore Malaysia's oldest museum, and savour local char kway teow and kopi.",
        ["Taiping Lake Gardens morning walk under ancient rain trees", "Perak Museum (oldest museum in Malaysia) & Heritage Trail", "Zoo Taiping & Night Safari option", "1 night heritage-town hotel with breakfast"],
        ["1 night 4-star Taiping lakeside hotel with breakfast", "Perak Museum admission & Taiping Heritage Trail map", "Morning bicycle rental at Lake Gardens"],
        ["Transport to Taiping", "Optional Night Safari ticket and dinners"],
        "1 night at Taiping Lakeview Heritage Hotel (4-star).",
        "Walkable and cycle-friendly town centre.",
        "Taiping receives brief refreshing afternoon showers; carry a compact umbrella.",
        day_specs=[
            ("Heritage Trail & Taiping Lake Gardens", "Explore historic buildings and cycle beneath giant rain trees.", "Welcome Drink", "Walking & Bicycle", [
                ("13:30", "Check-in & Perak Museum", "Discover 19th-century Perak natural and cultural history.", "2 hrs"),
                ("16:30", "Taiping Lake Gardens", "Scenic stroll and photography beneath arching angsana trees.", "2 hrs"),
            ], [("Zoo Taiping Night Safari", "Evening tram ride through nocturnal wildlife habitats.", 45.0)]),
            ("Antong Coffee Mill & Departure", "Visit Malaysia's oldest traditional wood-fired coffee mill.", "Hotel Breakfast", "Local Transfer", [
                ("09:00", "Antong Coffee Mill & Larut Matang Food Court", "Freshly roasted coffee and local breakfast.", "2 hrs"),
                ("12:00", "Check-out & Departure", "Onward journey.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "kuala-terengganu-crystal-mosque-heritage",
        "Kuala Terengganu Crystal Mosque & Drawbridge Escape",
        "3-day East Coast heritage trip with Islamic Civilization Park, Drawbridge, Chinatown, and batik workshops",
        "Kuala Terengganu", "Cultural & Heritage", 3, 760, 680, "/img/packages/kuala-terengganu.jpg",
        "Experience East Coast Malay artistry and waterfront architecture in Kuala Terengganu—from the gleaming Crystal Mosque and iconic Drawbridge to authentic hand-drawn batik and keropok lekor.",
        ["Crystal Mosque & Islamic Civilization Park river cruise", "Kuala Terengganu Drawbridge sky gallery", "Pasar Payang silk & batik market + Kampung Cina murals", "2 nights waterfront 4-star hotel with breakfast"],
        ["2 nights 4-star Kuala Terengganu waterfront hotel with breakfast", "Islamic Civilization Park & River Cruise tickets", "Drawbridge Sky Gallery admission & private airport transfers"],
        ["Flights to Kuala Terengganu", "Dinners and personal batik purchases"],
        "2 nights at Kuala Terengganu Drawbridge Waterfront Hotel (4-star).",
        "Private air-conditioned vehicle for airport and cultural stops.",
        "Modest dress recommended when entering Crystal Mosque grounds.",
        day_specs=[
            ("Arrival & Drawbridge Twilight", "Check in and admire Malaysia's first bascule drawbridge at sunset.", "Welcome Drink", "Private Airport Transfer", [
                ("14:00", "Check-in & Pantai Batu Buruk", "Sea breeze along the South China Sea.", "2 hrs"),
                ("17:30", "Kuala Terengganu Drawbridge Sky Gallery", "Sunset views over the river mouth.", "1 hr 30 mins"),
            ], []),
            ("Crystal Mosque, State Museum & Kampung Cina", "Discover East Coast Islamic art, royal boats, and vibrant heritage lanes.", "Hotel Breakfast", "Private MPV", [
                ("09:00", "Terengganu State Museum & Batik Workshop", "See historic Malay architecture and try batik canting.", "3 hrs"),
                ("14:30", "Crystal Mosque & River Cruise", "Iconic glass-and-steel mosque on Wan Man Island.", "2 hrs 30 mins"),
            ], []),
            ("Pasar Payang & Departure", "Shop for songket, keropok lekor, and silk before your flight.", "Hotel Breakfast", "Private Airport Transfer", [
                ("09:00", "Pasar Payang & Kampung Cina", "Traditional market and heritage alleyways.", "2 hrs"),
                ("12:00", "Airport Transfer", "Transfer to Sultan Mahmud Airport.", "45 mins"),
            ], []),
        ],
    ),

    # ---- CITY & CULINARY (5 unique destinations + Kuala Lumpur = 6) ----
    _build_extra_package(
        "johor-bahru-waterfront-culinary-weekend",
        "Johor Bahru Puteri Harbour & Heritage Cafe Weekend",
        "2-day southern city break with Tan Hiok Nee heritage cafes, Puteri Harbour marina, and laksa Johor",
        "Johor Bahru", "City & Culinary", 2, 480, 420, "/img/packages/johor-bahru.jpg",
        "Discover Johor Bahru's vibrant culinary scene and breezy waterfront marinas. Stroll Jalan Tan Hiok Nee for traditional banana cake and artisanal coffee, then unwind by yachts at Puteri Harbour.",
        ["Jalan Tan Hiok Nee heritage cafe & bakery crawl", "Sultan Abu Bakar Mosque & Royal Museum drive-past", "Puteri Harbour marina sunset promenade", "1 night 4-star JB waterfront hotel with breakfast"],
        ["1 night 4-star Johor Bahru hotel with breakfast", "Guided Tan Hiok Nee heritage food voucher", "Local shuttle to Puteri Harbour"],
        ["Transport to Johor Bahru", "Optional LEGOLAND tickets and personal shopping"],
        "1 night at Johor Bahru City Waterfront Hotel (4-star).",
        "Walkable heritage street plus local shuttle to Iskandar Puteri.",
        "Great for weekend getaways from KL or Singapore.",
        day_specs=[
            ("Heritage Street Food & Puteri Harbour Sunset", "Taste JB's legendary bakeries and enjoy marina twilight.", "Heritage Food Tasting", "Walking & Local Shuttle", [
                ("13:00", "Jalan Tan Hiok Nee & Hiap Joo Bakery", "Sample wood-fired banana cake and artisanal coffee.", "2 hrs 30 mins"),
                ("17:30", "Puteri Harbour Waterfront Marina", "Relaxed yacht-side promenade and seaside dining.", "2 hrs 30 mins"),
            ], []),
            ("Johor Premium Outlets & Departure", "Morning shopping or local laksa Johor before heading home.", "Hotel Breakfast", "Self / Optional Transfer", [
                ("10:00", "Laksa Johor Brunch & Check-out", "Taste Johor's signature spaghetti-style fish laksa.", "2 hrs"),
            ], []),
        ],
    ),
    _build_extra_package(
        "putrajaya-lakeside-architecture-cruise",
        "Putrajaya Lakeside Architecture & Sunset Cruise",
        "2-day modern garden-city escape with Putra Mosque, Cruise Tasik Putrajaya, and illuminated bridges",
        "Putrajaya", "City & Culinary", 2, 420, None, "/img/packages/putrajaya.jpg",
        "Enjoy a serene architectural getaway in Malaysia's garden city. Glide across Putrajaya Lake at sunset past the rose-domed Putra Mosque and futuristic cable-stayed bridges.",
        ["Sunset Cruise Tasik Putrajaya sightseeing boat", "Putra Mosque, Perdana Putra & Seri Wawasan Bridge", "Botanical Garden & Moroccan Pavilion photo tour", "1 night lakeside 4-star resort with breakfast"],
        ["1 night Putrajaya lakeside 4-star hotel with breakfast", "Cruise Tasik Putrajaya boarding ticket", "Moroccan Pavilion & Botanical Garden entry"],
        ["Transport to Putrajaya", "Lunches and dinners"],
        "1 night at Putrajaya Lakeside Resort Hotel (4-star).",
        "Connected via ERL KLIA Transit and local lakeside transfers.",
        "Evening bridge lights illuminate nightly from 19:30 onwards.",
        day_specs=[
            ("Putra Mosque & Sunset Lake Cruise", "Explore grand Islamic architecture and glide across Putrajaya Lake.", "Welcome Drink", "Lakeside Shuttle & Boat", [
                ("14:00", "Check-in & Putra Square", "Visit the rose-granite Putra Mosque.", "2 hrs"),
                ("17:45", "Cruise Tasik Putrajaya", "Scenic boat tour past iconic illuminated bridges.", "1 hr 15 mins"),
            ], []),
            ("Moroccan Pavilion & Departure", "Morning stroll through Putrajaya Botanical Garden.", "Hotel Breakfast", "Lakeside Shuttle", [
                ("09:00", "Botanical Garden & Moroccan Pavilion", "Intricate Moorish tilework and lakeside trails.", "2 hrs"),
                ("12:00", "Check-out & Departure", "Easy 25-minute link to KL or KLIA.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "alor-setar-kedah-royal-paddy-culinary",
        "Alor Setar Royal Heritage & Paddy Culinary Escape",
        "3-day northern Kedah getaway featuring Zahir Mosque, Alor Setar Tower, Paddy Museum, and nasi kandar",
        "Alor Setar", "City & Culinary", 3, 640, None, "/img/packages/alor-setar.jpg",
        "Explore Malaysia's 'Rice Bowl' capital. Admire the five black domes of Zahir Mosque, take in emerald paddy horizons from Alor Setar Tower, and enjoy authentic northern Kedah nasi kandar and laksa.",
        ["Zahir Mosque, Royal Museum & Balai Besar heritage square", "Alor Setar Tower 360-degree observation deck", "Kedah Paddy Museum (Muzium Padi) & Gunung Keriang", "2 nights 4-star Alor Setar hotel with daily breakfast"],
        ["2 nights 4-star Alor Setar hotel with daily breakfast", "Tickets to Alor Setar Tower & Kedah Paddy Museum", "Private local transfers & northern culinary guide"],
        ["Flights or ETS train to Alor Setar", "Dinners and personal shopping"],
        "2 nights at Alor Setar Grand City Hotel (4-star).",
        "Private air-conditioned sedan for city and Gunung Keriang stops.",
        "Also makes an ideal northern stopover before Kuala Kedah ferry to Langkawi.",
        day_specs=[
            ("Arrival & Royal Heritage Square", "Explore Kedah's historic sultanate heart.", "Welcome Drink", "Private Transfer", [
                ("14:00", "Check-in & Zahir Mosque", "Admire Moorish arches and Balai Nobat.", "2 hrs 30 mins"),
                ("18:30", "Pekan Rabu & Northern Dinner", "Sample Kedah laksa and traditional kuih.", "2 hrs"),
            ], []),
            ("Paddy Museum, Gunung Keriang & Alor Setar Tower", "See 360-degree panoramic paddy mural and city skyline.", "Hotel Breakfast", "Private Sedan", [
                ("09:30", "Muzium Padi & Gunung Keriang", "Revolving mural gallery and limestone caves.", "3 hrs"),
                ("16:30", "Alor Setar Tower Observation Deck", "Sunset views across northern rice plains.", "1 hr 30 mins"),
            ], []),
            ("Morning Kopi & Departure", "Final northern breakfast before onward travel.", "Hotel Breakfast", "Private Transfer", [
                ("10:00", "Check-out & Transfer", "Transfer to airport or ETS station.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "kota-bharu-siti-khadijah-kelantan-flavours",
        "Kota Bharu Pasar Siti Khadijah & Kelantan Flavours",
        "3-day East Coast cultural & food discovery featuring Pasar Siti Khadijah, nasi kerabu, and wau crafts",
        "Kota Bharu", "City & Culinary", 3, 690, 610, "/img/packages/kota-bharu.jpg",
        "Dive into the rich Malay traditions and bold flavours of Kelantan. Experience the vibrant octagonal Pasar Siti Khadijah market, taste authentic blue-rice nasi kerabu, and watch master kite-makers.",
        ["Pasar Siti Khadijah morning market & batik shopping", "Kelantan Royal Museum (Istana Jahar) & Craft Village", "Curated Kelantanese culinary trail (Nasi Kerabu, Ayam Percik, Akok)", "Pantai Cahaya Bulan coastal breeze & kite-making visit"],
        ["2 nights 4-star Kota Bharu central hotel with breakfast", "Guided Pasar Siti Khadijah & Craft Village tour", "1 authentic Kelantanese heritage lunch", "Return Sultan Ismail Petra Airport transfers"],
        ["Flights to Kota Bharu", "Dinners and personal textile purchases"],
        "2 nights at Kota Bharu Heritage City Hotel (4-star).",
        "Private air-conditioned MPV for airport and coastal transfers.",
        "Note that Kelantan's weekend falls on Friday and Saturday.",
        day_specs=[
            ("Arrival & Pantai Cahaya Bulan", "Arrive in Kota Bharu and enjoy coastal breeze and keropok.", "Welcome Drink", "Private Airport Transfer", [
                ("14:00", "Check-in", "Transfer from Kota Bharu Airport.", "1 hr"),
                ("16:30", "Pantai Cahaya Bulan & Wau Craft Workshop", "See traditional Kelantanese moon-kite artisans.", "2 hrs"),
            ], []),
            ("Pasar Siti Khadijah, Istana Jahar & Food Trail", "Colourful morning market followed by royal palaces and local cuisine.", "Breakfast & Kelantanese Lunch", "Guided Walking & Shuttle", [
                ("08:30", "Pasar Siti Khadijah Market", "Photograph the famous octagonal market from the upper gallery.", "2 hrs"),
                ("11:00", "Istana Jahar & Kampung Kraftangan", "Silversmithing, songket weaving, and royal heritage.", "2 hrs 30 mins"),
                ("13:30", "Authentic Nasi Kerabu & Ayam Percik Lunch", "Savour signature Kelantanese dishes.", "1 hr 30 mins"),
            ], []),
            ("Kopitiam Morning & Departure", "Traditional breakfast before airport transfer.", "Hotel Breakfast", "Private Airport Transfer", [
                ("09:30", "Check-out & Airport Transfer", "Transfer to Sultan Ismail Petra Airport.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "sandakan-sepilok-kinabatangan-wildlife-food",
        "Sandakan Sepilok Orangutans & Waterfront Culinary Tour",
        "5-day eastern Sabah journey combining Sepilok Sanctuary, Sun Bears, Kinabatangan River, and seafood",
        "Sandakan", "City & Culinary", 5, 1580, 1390, "/img/packages/sandakan.jpg",
        "Discover Sabah's 'Little Hong Kong'—famed for both world-class wildlife sanctuaries and iconic East Sabah seafood, UFO tarts, and heritage trails.",
        ["Sepilok Orangutan Rehabilitation Centre & Bornean Sun Bear Centre", "2-day Kinabatangan River wildlife safari (pygmy elephants & hornbills)", "Sandakan Heritage Trail, Agnes Keith House & English Tea House", "Sim-Sim stilt village seafood & Sandakan culinary walk"],
        ["4 nights accommodation (2 Sandakan + 2 Kinabatangan riverside lodge) with daily breakfast", "Return Sandakan Airport transfers", "All sanctuary entry fees & 3 Kinabatangan river cruises with meals"],
        ["Flights to Sandakan", "Camera fees at sanctuaries (RM 10) and personal expenses"],
        "2 nights Sandakan Waterfront Hotel + 2 nights Kinabatangan Nature Lodge.",
        "Private air-conditioned transfer and motorized river safari boats.",
        "Carry binoculars and neutral-coloured clothing for river wildlife cruises.",
        day_specs=[
            ("Sandakan Arrival & Heritage Trail", "Explore Agnes Keith House and colonial hilltop views.", "English Tea", "Private Transfer", [
                ("13:30", "Check-in & Sandakan Heritage Trail", "Visit historic staircase, mosque, and English Tea House.", "3 hrs"),
            ], []),
            ("Sepilok Orangutans, Sun Bears & Kinabatangan", "Visit world-famous sanctuaries before heading to the river.", "Breakfast, Lunch & River Dinner", "Private Van & Boat", [
                ("09:00", "Sepilok Orangutan & Sun Bear Centres", "Morning feeding session and rainforest boardwalk.", "3 hrs 30 mins"),
                ("16:00", "First Kinabatangan River Wildlife Cruise", "Spot proboscis monkeys, crocodiles, and hornbills.", "2 hrs"),
            ], []),
            ("Kinabatangan Dawn & Dusk River Safaris", "Full day immersed in Sabah's richest wildlife corridor.", "Full Board at Lodge", "Safari Riverboat", [
                ("06:30", "Oxbow Lake Dawn Cruise", "Misty morning birding and wildlife spotting.", "2 hrs 30 mins"),
                ("16:00", "Afternoon Kinabatangan Safari", "Search for wild Bornean pygmy elephants.", "2 hrs 30 mins"),
            ], []),
            ("Return to Sandakan & Sim-Sim Seafood", "Return to town for famous stilt-village seafood and local pastries.", "Breakfast & Seafood Dinner", "Private Van", [
                ("10:00", "Return Drive to Sandakan", "Check into waterfront hotel.", "2 hrs 30 mins"),
                ("18:00", "Sim-Sim Water Village Seafood Feast", "Fresh coastal seafood over stilts.", "2 hrs"),
            ], []),
            ("Sandakan Central Market & Departure", "Pick up local UFO tarts before your flight.", "Hotel Breakfast", "Private Airport Transfer", [
                ("09:30", "Central Market & Airport Transfer", "Transfer to Sandakan Airport.", "1 hr 30 mins"),
            ], []),
        ],
    ),

    # ---- FAMILY GETAWAY (6 unique destinations!) ----
    _build_extra_package(
        "genting-highlands-skyway-family-escape",
        "Genting Highlands Awana SkyWay & Cloud Family Escape",
        "2-day cool mountain family break with glass-floor cable car, Chin Swee Temple, and SkyAvenue fun",
        "Genting Highlands", "Family Getaway", 2, 495, 440, "/img/packages/genting-highlands.jpg",
        "Enjoy a thrilling cool-weather family escape just 50 minutes from Kuala Lumpur. Glide over ancient rainforest aboard the Awana SkyWay, explore mountainside temples, and enjoy indoor family attractions.",
        ["Return Awana SkyWay cable car tickets", "Chin Swee Caves Temple pagoda stopover", "SkyAvenue indoor dining & Skytropolis access", "1 night highland family hotel with buffet breakfast"],
        ["1 night 4-star Genting Highlands family hotel with breakfast", "Return Awana SkyWay cable car passes", "Chin Swee Caves Temple stopover"],
        ["Theme park ride wristbands (addable at park)", "Transport to Awana SkyCentral"],
        "1 night at Genting Highland Resort Hotel (4-star).",
        "Awana SkyWay gondola system connecting mid-hill to peak.",
        "Bring a jacket as peak temperatures average 16–20°C.",
        recommended=True,
        day_specs=[
            ("SkyWay Ascent, Chin Swee Temple & SkyAvenue", "Ride above the clouds and explore indoor mountain entertainment.", "Welcome Refreshment", "Awana SkyWay Cable Car", [
                ("12:00", "Awana SkyWay & Chin Swee Caves Temple", "Scenic mid-hill temple pagoda walk.", "2 hrs"),
                ("15:00", "Hotel Check-in & SkyAvenue", "Explore family entertainment and evening light shows.", "3 hrs"),
            ], [("SkyWorlds Theme Park Pass", "Full-day outdoor theme park admission.", 165.0)]),
            ("Premium Outlets & Departure", "Morning highland breeze and outlet shopping before descending.", "Hotel Breakfast", "Awana SkyWay Cable Car", [
                ("10:00", "Genting Highlands Premium Outlets", "Open-air mountain outlet shopping.", "2 hrs"),
            ], []),
        ],
    ),
    _build_extra_package(
        "desaru-coast-beach-waterpark-family",
        "Desaru Coast Beachfront & Waterpark Family Holiday",
        "3-day Johor coastal resort getaway with Adventure Waterpark, Fruit Farm, and wide golden sands",
        "Desaru Coast", "Family Getaway", 3, 880, 780, "/img/packages/desaru.jpg",
        "A premier Malaysian family beach holiday along Johor's sunlit east coast. Splash through one of the world's largest wave pools, tour Desaru Fruit Farm, and unwind at a resort overlooking the sea.",
        ["Adventure Waterpark Desaru Coast family admission", "Desaru Fruit Farm guided tour & tropical fruit tasting", "2 nights 4-star beachfront resort with buffet breakfast", "Wide golden beach & resort infinity pool"],
        ["2 nights 4-star Desaru Coast resort with daily breakfast", "Adventure Waterpark 1-day admission", "Desaru Fruit Farm guided tour & fruit platter"],
        ["Transport to Desaru Coast", "Lunches, dinners, and water sports"],
        "2 nights at Desaru Coast Beachfront Family Resort (4-star).",
        "Complimentary Desaru Coast resort shuttle between hotel and waterpark.",
        "Bring swimwear, rash guards, and sunblock for waterpark fun.",
        featured=True,
        day_specs=[
            ("Coastal Arrival & Beachfront Pool", "Check into your resort and enjoy the golden shoreline.", "Welcome Drink", "Resort Shuttle", [
                ("14:00", "Resort Check-in & Beach Time", "Relax along Desaru's wide sandy beach.", "3 hrs"),
            ], []),
            ("Adventure Waterpark Desaru Coast", "Full day of slides, lazy river, and giant wave pool.", "Hotel Breakfast", "Resort Shuttle", [
                ("10:00", "Adventure Waterpark Full Day", "20+ wet and dry rides for kids and adults.", "5 hrs"),
            ], []),
            ("Desaru Fruit Farm & Departure", "Taste fresh tropical fruits before heading home.", "Breakfast & Fruit Tasting", "Local Shuttle", [
                ("09:30", "Desaru Fruit Farm Tour", "Explore 100+ tropical fruit varieties and petting zoo.", "2 hrs"),
                ("12:30", "Check-out & Departure", "Onward journey.", "1 hr"),
            ], []),
        ],
    ),
    _build_extra_package(
        "port-dickson-lighthouse-beach-family",
        "Port Dickson Cape Rachado & Beach Resort Family Break",
        "2-day easy coastal weekend featuring sandy beaches, Cape Rachado lighthouse walk, and Army Museum",
        "Port Dickson", "Family Getaway", 2, 460, 395, "/img/packages/port-dickson.jpg",
        "The classic, stress-free Negeri Sembilan beach break for families. Enjoy resort pools, a shaded coastal forest walk to the historic Cape Rachado Lighthouse, and interactive exhibits at the Army Museum.",
        ["1 night beachfront family resort stay with breakfast", "Tanjung Tuan (Cape Rachado) lighthouse & sea-view walk", "Port Dickson Army Museum & Teluk Kemang sunset"],
        ["1 night 4-star Port Dickson beachfront resort with breakfast", "Tanjung Tuan Forest Reserve entry", "Family beach & resort pool access"],
        ["Transport to Port Dickson", "Water sports and dinners"],
        "1 night at Port Dickson Seaside Family Resort (4-star).",
        "Easy 75-minute highway drive from Kuala Lumpur or Melaka.",
        "Wear sneakers for the paved 20-minute hillside walk to Cape Rachado Lighthouse.",
        day_specs=[
            ("Beach Arrival & Sunset Swim", "Settle into your seaside resort and enjoy warm coastal breezes.", "Welcome Drink", "Self-Drive / Optional Transfer", [
                ("14:00", "Check-in & Resort Pool", "Relax by the beach and kids' water slides.", "3 hrs"),
                ("18:00", "Teluk Kemang Beach Sunset", "Golden hour stroll by the Straits of Malacca.", "1 hr 30 mins"),
            ], []),
            ("Cape Rachado Lighthouse, Army Museum & Departure", "Morning forest-to-sea views and family museum visit.", "Hotel Breakfast", "Local Drive", [
                ("09:00", "Cape Rachado Lighthouse Walk", "16th-century hilltop lighthouse overlooking turquoise coves.", "1 hr 30 mins"),
                ("11:00", "Port Dickson Army Museum", "Outdoor aircraft, tanks, and underground tunnel exhibits.", "1 hr 30 mins"),
            ], []),
        ],
    ),
    _build_extra_package(
        "cherating-turtle-sanctuary-surf-family",
        "Cherating Turtle Sanctuary, Mangroves & Surf Family Trip",
        "3-day Pahang east coast escape with sea turtle conservation, firefly river cruise, and calm surf beaches",
        "Cherating", "Family Getaway", 3, 790, None, "/img/packages/cherating.jpg",
        "Unwind along Pahang's laid-back palm-fringed coast. Visit the Cherating Turtle Sanctuary, glide through magical glowing firefly mangroves at night, and enjoy gentle beachfront waves.",
        ["Cherating Turtle Sanctuary conservation visit", "Evening Cherating River firefly boat cruise", "Limbong Art batik painting family workshop", "2 nights beachfront resort stay with breakfast"],
        ["2 nights 4-star Cherating beachfront resort with daily breakfast", "Evening firefly mangrove boat cruise", "Family batik painting session"],
        ["Transport to Cherating", "Surf lessons and unscheduled meals"],
        "2 nights at Cherating Palm Beachfront Resort (4-star).",
        "Walkable beach village with local boat jetty transfers.",
        "Firefly cruises operate nightly weather permitting; turtle nesting peaks May–August.",
        day_specs=[
            ("Beach Arrival & Firefly River Cruise", "Arrive on the East Coast and witness glowing mangroves after dusk.", "Welcome Drink", "Local Boat", [
                ("14:00", "Resort Check-in & Beach Walk", "Unwind under swaying coconut palms.", "3 hrs"),
                ("19:45", "Cherating River Firefly Cruise", "Quiet boat ride through illuminated mangrove banks.", "1 hr 30 mins"),
            ], []),
            ("Turtle Sanctuary & Batik Workshop", "Educational wildlife morning and creative family afternoon.", "Hotel Breakfast", "Local Shuttle", [
                ("09:30", "Cherating Turtle Sanctuary", "Learn about Malaysian sea turtle conservation.", "1 hr 30 mins"),
                ("14:00", "Limbong Art Batik Painting", "Paint your own Malaysian batik keepsake.", "2 hrs"),
            ], []),
            ("Sunrise Swim & Departure", "Peaceful East Coast sunrise before heading home.", "Hotel Breakfast", "Self / Optional Transfer", [
                ("09:30", "Final Beach Morning & Check-out", "Relaxed departure.", "2 hrs"),
            ], []),
        ],
    ),
    _build_extra_package(
        "sekinchan-paddy-fields-fishing-village",
        "Sekinchan Paddy Fields & Fishing Village Family Break",
        "2-day budget Selangor countryside getaway with paddy cycling, Redang Beach wishing tree, and seafood",
        "Sekinchan", "Family Getaway", 2, 380, 340, "/img/packages/sekinchan.jpg",
        "A joyful, affordable countryside escape just 90 minutes from Kuala Lumpur. Cycle through endless green or golden paddy fields, tour a working rice factory, and feast on fresh Bagan fishing-village seafood.",
        ["Guided Paddy Gallery & rice-milling museum visit", "Family bicycle ride along scenic paddy lanes", "Pantai Redang Wishing Tree & sunset kite flying", "1 night boutique paddy-view stay with breakfast"],
        ["1 night Sekinchan boutique paddy-view hotel with breakfast", "Paddy Gallery admission & local rice souvenir", "2-hour family bicycle rental"],
        ["Transport to Sekinchan", "Bagan seafood meals"],
        "1 night at Sekinchan Paddy View Boutique Hotel (3.5-star).",
        "Easy 90-minute drive from Kuala Lumpur; flat cycling roads throughout.",
        "Fields are lush green in Mar–Apr & Sep–Oct, and golden yellow in May & Nov.",
        day_specs=[
            ("Paddy Cycling & Pantai Redang Sunset", "Cycle across scenic rice fields and fly kites by the coast.", "Welcome Drink", "Bicycle", [
                ("13:00", "Paddy Processing Factory & Gallery", "Learn how Malaysian pearl rice is grown and milled.", "1 hr 30 mins"),
                ("16:00", "Paddy Field Cycling & Pantai Redang", "Photo stops at Ah Ma House and the seaside Wishing Tree.", "2 hrs 30 mins"),
            ], []),
            ("Bagan Fishing Village & Departure", "Watch fishing boats unload fresh catch before heading home.", "Hotel Breakfast", "Self-Drive", [
                ("09:00", "Bagan Fishing Jetty & Mango King", "Pick up fresh local mangoes and seafood snacks.", "2 hrs"),
            ], []),
        ],
    ),
    _build_extra_package(
        "labuan-marine-park-island-grand-family",
        "Labuan Island, Rusukan Marine Park & Peace Park Getaway",
        "5-day Federal Territory island escape featuring Rusukan Besar snorkelling, Chimney Museum, and duty-free marina",
        "Labuan", "Family Getaway", 5, 1860, 1680, "/img/packages/labuan.jpg",
        "Explore Malaysia's peaceful offshore island territory off Borneo. Combine coral-reef snorkelling at Pulau Rusukan Besar with historic Peace Park visits, sunset marinas, and duty-free family shopping.",
        ["Pulau Rusukan Besar & Kuraman Marine Park snorkelling day trip", "Labuan Chimney Museum, Peace Park & Surrender Point", "Labuan Bird Park & Financial Park duty-free plaza", "4 nights 4-star Labuan waterfront resort with daily breakfast"],
        ["4 nights 4-star Labuan beachfront/marina hotel with daily breakfast", "Return Labuan Airport private transfers", "Full-day Marine Park speedboat & snorkel trip with lunch", "Half-day island heritage & Bird Park tour"],
        ["Flights or ferry to Labuan", "Unscheduled dinners and duty-free purchases"],
        "4 nights at Labuan Waterfront Marina Resort (4-star).",
        "Private air-conditioned MPV and licensed marine park boats.",
        "Calm, uncrowded island roads make Labuan ideal for relaxed family holidays.",
        day_specs=[
            ("Labuan Arrival & Marina Sunset", "Arrive on Labuan Island and enjoy waterfront views.", "Welcome Drink", "Private Airport Transfer", [
                ("14:00", "Check-in & Waterfront Promenade", "Unwind beside yachts and calm coastal parks.", "2 hrs 30 mins"),
            ], []),
            ("Labuan Marine Park (Rusukan Besar & Kuraman)", "Full day of coral snorkelling and white-sand beaches.", "Breakfast & Island Lunch", "Marine Speedboat", [
                ("08:30", "Rusukan Besar & Kuraman Island", "Crystal reefs, sea turtles, and quiet sandy coves.", "5 hrs 30 mins"),
            ], []),
            ("Chimney Museum, Bird Park & Peace Park", "Discover Labuan's rich maritime history and tropical birds.", "Hotel Breakfast", "Private MPV", [
                ("09:00", "The Chimney & Labuan Bird Park", "Iconic red-brick landmark and walk-in aviaries.", "3 hrs"),
                ("14:30", "Peace Park & Surrender Point", "Tranquil coastal gardens and sunset lookout.", "2 hrs"),
            ], []),
            ("Pantai Layang-Layangan & Duty-Free Leisure", "Relaxed beach morning and duty-free shopping afternoon.", "Hotel Breakfast", "Private MPV", [
                ("09:30", "Pantai Layang-Layangan", "Quiet sandy beach with coastal views.", "2 hrs 30 mins"),
                ("14:30", "Financial Park Duty-Free Shopping", "Chocolates, souvenirs, and family dining.", "2 hrs 30 mins"),
            ], []),
            ("Island Breakfast & Departure", "Final seaside breakfast before airport transfer.", "Hotel Breakfast", "Private Airport Transfer", [
                ("10:00", "Check-out & Labuan Airport Transfer", "15-minute transfer to Labuan Airport.", "45 mins"),
            ], []),
        ],
    ),
]

ALL_PACKAGES_DATA = PACKAGES_DATA[:5] + EXTRA_PACKAGES_DATA


def seed_packages_if_empty(sync_unique=False):
    """Idempotently add any missing commercial travel packages and promo codes without touching existing rows.

    When sync_unique=True, removes legacy duplicate-destination packages that have no bookings
    (or unpublishes them if bookings exist) so the catalog displays 30 unique Malaysian destinations.
    """
    from models import Booking

    target_slugs = {p["slug"] for p in ALL_PACKAGES_DATA}
    if sync_unique:
        for old_pkg in TravelPackage.query.all():
            if old_pkg.slug not in target_slugs:
                if Booking.query.filter_by(package_id=old_pkg.id).first():
                    old_pkg.is_published = False
                else:
                    db.session.delete(old_pkg)
        db.session.commit()

    existing_slugs = {s for (s,) in db.session.query(TravelPackage.slug).all()}
    added_packages = 0

    for p in ALL_PACKAGES_DATA:
        if p["slug"] in existing_slugs:
            continue
        pkg = TravelPackage(
            slug=p["slug"],
            title=p["title"],
            subtitle=p["subtitle"],
            destination=p["destination"],
            category=p["category"],
            duration_days=p["duration_days"],
            duration_nights=p["duration_nights"],
            price_per_person=p["price_per_person"],
            promo_price=p["promo_price"],
            capacity=p["capacity"],
            hero_image=p["hero_image"],
            gallery_json=json.dumps(p["gallery"]),
            description=p["description"],
            highlights_json=json.dumps(p["highlights"]),
            inclusions_json=json.dumps(p["inclusions"]),
            exclusions_json=json.dumps(p["exclusions"]),
            accommodation_details=p["accommodation_details"],
            transportation_details=p["transportation_details"],
            important_info=p["important_info"],
            is_published=p["is_published"],
            is_featured=p["is_featured"],
            is_recommended=p["is_recommended"],
        )
        db.session.add(pkg)
        db.session.flush()

        for start_d, end_d, slots in _future_dates(p["duration_days"], p["capacity"]):
            db.session.add(PackageDate(
                package_id=pkg.id,
                start_date=start_d,
                end_date=end_d,
                available_slots=slots,
                booked_slots=0,
                is_active=True,
            ))

        for day in p["itinerary"]:
            db.session.add(PackageItineraryDay(
                package_id=pkg.id,
                day_number=day["day_number"],
                title=day["title"],
                summary=day["summary"],
                image_url=day["image_url"],
                meals=day["meals"],
                transport=day["transport"],
                activities_json=json.dumps(day["activities"]),
                optional_activities_json=json.dumps(day.get("optional_activities", [])),
            ))
        added_packages += 1

    if PromoCode.query.count() == 0:
        today = date.today()
        for pr in PROMOS_DATA:
            db.session.add(PromoCode(
                code=pr["code"],
                description=pr["description"],
                discount_type=pr["discount_type"],
                discount_value=pr["discount_value"],
                min_spend=pr["min_spend"],
                max_discount=pr["max_discount"],
                valid_from=today - timedelta(days=1),
                valid_until=today + timedelta(days=365),
                is_active=True,
            ))

    db.session.commit()
    return added_packages


if __name__ == "__main__":
    import sys
    from app import create_app
    sync = "--sync" in sys.argv
    app = create_app()
    with app.app_context():
        added = seed_packages_if_empty(sync_unique=sync)
        total = TravelPackage.query.filter_by(is_published=True).count()
        print(f"Added {added} new unique travel packages (published in DB: {total}).")
