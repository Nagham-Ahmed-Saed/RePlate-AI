"""Geo helpers: city lookup for Egyptian cities, haversine distance, duration estimate.

City coordinates are APPROXIMATE city centres, used only when a provider/recipient was
saved without explicit latitude/longitude. Rows store where the coordinates came from
(`coordinates_source`: "provided" | "city_lookup"). Add more cities to CITIES as needed.
"""
import math
import re

# (english name, arabic name, latitude, longitude)
CITIES = [
    ("Cairo", "القاهرة", 30.0444, 31.2357),
    ("Giza", "الجيزة", 30.0131, 31.2089),
    ("Alexandria", "الإسكندرية", 31.2001, 29.9187),
    ("Tanta", "طنطا", 30.7865, 31.0004),
    ("Mansoura", "المنصورة", 31.0409, 31.3785),
    ("Damanhur", "دمنهور", 31.0341, 30.4682),
    ("Zagazig", "الزقازيق", 30.5877, 31.5020),
    ("Ismailia", "الإسماعيلية", 30.5965, 32.2715),
    ("Port Said", "بورسعيد", 31.2653, 32.3019),
    ("Suez", "السويس", 29.9668, 32.5498),
    ("Hurghada", "الغردقة", 27.2579, 33.8116),
    ("Luxor", "الأقصر", 25.6872, 32.6396),
    ("Aswan", "أسوان", 24.0889, 32.8998),
    ("Assiut", "أسيوط", 27.1809, 31.1837),
    ("Sohag", "سوهاج", 26.5591, 31.6957),
    ("Qena", "قنا", 26.1551, 32.7160),
    ("Minya", "المنيا", 28.1099, 30.7503),
    ("Beni Suef", "بني سويف", 29.0661, 31.0994),
    ("Fayoum", "الفيوم", 29.3084, 30.8428),
    ("Kafr El Sheikh", "كفر الشيخ", 31.1107, 30.9388),
    ("Shebin El Kom", "شبين الكوم", 30.5972, 31.0045),
    ("Benha", "بنها", 30.4660, 31.1848),
    ("Damietta", "دمياط", 31.4165, 31.8133),
    ("Sharm El Sheikh", "شرم الشيخ", 27.9158, 34.3300),
    ("Marsa Matruh", "مرسى مطروح", 31.3543, 27.2373),
    ("El Mahalla El Kubra", "المحلة الكبرى", 30.9700, 31.1669),
    ("6th of October", "6 أكتوبر", 29.9285, 30.9188),
    ("New Cairo", "القاهرة الجديدة", 30.0074, 31.4913),
    ("Arish", "العريش", 31.1316, 33.7984),
]


def _normalize(text):
    text = str(text).strip().lower()
    text = re.sub(r"[\u064b-\u065f\u0640]", "", text)  # Arabic diacritics / tatweel
    text = text.translate(str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ة": "ه"}))
    text = re.sub(r"\b(el|al)[\s-]+", "", text)  # "El Mahalla" == "Mahalla"
    return re.sub(r"\s+", " ", text)


_LOOKUP = {}
for _en, _ar, _lat, _lng in CITIES:
    _LOOKUP[_normalize(_en)] = (_lat, _lng)
    _LOOKUP[_normalize(_ar)] = (_lat, _lng)
# Longest names first so "new cairo" wins over "cairo" when searching inside a string.
_LOOKUP_KEYS = sorted(_LOOKUP, key=len, reverse=True)


def lookup_city(location):
    """Return (lat, lng) for a free-text location like "Tanta" or "Tanta, Egypt", else None."""
    if not location:
        return None
    normalized = _normalize(location)
    if normalized in _LOOKUP:
        return _LOOKUP[normalized]
    for part in re.split(r"[,،\-/]", normalized):
        part = part.strip()
        if part in _LOOKUP:
            return _LOOKUP[part]
    for key in _LOOKUP_KEYS:
        if re.search(rf"(?<!\w){re.escape(key)}(?!\w)", normalized):
            return _LOOKUP[key]
    return None


def haversine_km(lat1, lng1, lat2, lng2):
    """Straight-line (great-circle) distance in km."""
    radius = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    d_lat = p2 - p1
    d_lng = math.radians(lng2 - lng1)
    a = math.sin(d_lat / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(d_lng / 2) ** 2
    return 2 * radius * math.asin(math.sqrt(a))


def estimate_duration_min(distance_km, avg_speed_kmh):
    """ESTIMATED travel time in minutes from straight-line distance and an average speed."""
    if avg_speed_kmh <= 0:
        return None
    return max(1, math.ceil(distance_km / avg_speed_kmh * 60))
