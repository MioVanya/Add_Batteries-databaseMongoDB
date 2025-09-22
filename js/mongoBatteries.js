const OK=0;
const ERROR_NO_SUCH_BATTERY=-1;
const ERROR_OUT_OF_STOCK=-2;

require("dotenv").config();
const { MongoClient } = require("mongodb");
const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);
let db;

exports.initialise = async function() 
{
    try 
    {
        const database = await connect();
        if (database) 
        {
            console.log("✅ Database initialised successfully");
            return OK;
        } 
        else 
        {
            console.error("❌ Database initialisation failed");
            return ERROR_NO_SUCH_BATTERY;
        }
    } 
    catch (err) 
    {
        console.error("❌ Error during initialisation:", err);
        return ERROR_NO_SUCH_BATTERY;
    }
};

async function connect() 
{
    if (!db) 
    {
        try 
        {
            await client.connect();
            console.log("✅ Connected to MongoDB");
            db = client.db("mydb"); // change if needed
        } 
        catch (err) 
        {
            console.error("❌ Failed to connect to MongoDB:", err);
        }
  }
  return db;
}

exports.getBatteryList = async function(marka) 
{
    try 
    {
        const db = await connect();
        const battery = db.collection("Battery");
        const results = await battery.find({ 
            marka: { $regex: new RegExp(`^${marka}$`, 'i') } 
        }).toArray();

        return results;
    } 
    catch (err) 
    {
        console.error("❌ Error fetching batteries:", err);
        throw err;
    }
};

exports.buyBattery = async function(anID) 
{
  try
  {
    const db = await connect();
    const battery = db.collection("Battery");
    // '$gte' znaczy '>='
    console.log("buyBattery: ID="+anID);
    let intID=parseInt(anID);
    const result = await battery.updateOne({ id: intID, available: { $gte: 1 }}, { $inc: { available: -1 } } );
    if (result.matchedCount === 0) {
    return ERROR_OUT_OF_STOCK;
  }
   return OK;
} catch (err) {
  console.error('Error buying battery:', err);
  return ERROR_OUT_OF_STOCK;
}
};

exports.addBatteryType=async function(brand, price, available, length, width, height, ampere, amp, image) 
{
    try
    {
        const db = await connect();
        const batteries = db.collection("Battery");

        const last = await batteries.find().sort({ id: -1 }).limit(1).toArray();

        let newId;
        if (last.length > 0) {
            newId = last[0].id + 1;
            } else {
                newId = 1;
                }

        const battery = {
            id: newId, 
            marka: brand,
            amper: parseInt(ampere),
            amp: parseFloat(amp),
            length: parseFloat(length),
            width: parseFloat(width),
            height: parseFloat(height),
            available: parseInt(available),
            price: parseFloat(price),
            image: image
        };

        const result = await batteries.insertOne(battery);

        if (result.insertedId) {
            console.log(`✅ Battery added with id=${newId}`);
            return 0; // OK
            } else {
                console.log("❌ Battery not inserted");
                return -1; // ERROR
                }
            } catch (err) {
                console.error("❌ Error adding battery:", err);
                return -1;
            }
        }