import pymongo

client = pymongo.MongoClient("mongodb://localhost:27017")
db = client["phishguard_auth"]
db["users"].update_many({}, {"$set": {"status": "Active"}})
print("Reset all user statuses to Active")
