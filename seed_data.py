import json
from pymongo import MongoClient

# === CONFIG ===
MONGO_URI = "mongodb+srv://Sahil:Sahil%402107@cluster0.w4drxu2.mongodb.net/Housify1?retryWrites=true&w=majority&appName=Cluster0"  # or your Atlas connection string
DB_NAME = "Housify1"
COLLECTION_NAME = "properties"

# === CONNECT ===
client = MongoClient(MONGO_URI)
db = client[DB_NAME]
collection = db[COLLECTION_NAME]

# === LOAD JSON DATA ===
with open("housedataset.json", "r", encoding="utf-8") as f:
    data = json.load(f)

# === INSERT INTO MONGODB ===
result = collection.insert_many(data)

print(f"Inserted {len(result.inserted_ids)} records into '{COLLECTION_NAME}' collection.")
