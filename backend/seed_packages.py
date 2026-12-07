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


def seed_packages_if_empty():
    """Add commercial travel packages and promo codes if none exist yet."""
    added_packages = 0
    if TravelPackage.query.count() == 0:
        for p in PACKAGES_DATA:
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
