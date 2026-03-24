package database

import (
	"context"
	"log"
	"nova-cloud/structs"
	"os"
	"strings"
	"time"

	"github.com/cactus/gostrftime"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

var DB *mongo.Client

func Connect() *mongo.Client {
	clientOptions := options.Client().ApplyURI(os.Getenv("MONGO_URL"))
	client, err := mongo.Connect(context.TODO(), clientOptions)
	if err != nil {
		log.Println("Connect1:", err)
	}
	err = client.Ping(context.TODO(), nil)

	if err != nil {
		log.Println("Connect2:", err)
	}

	log.Println("Connected to MongoDB from GO!")

	return client
}
func SaveCsrf(subId string, cartResult structs.CartResult) {

	if subId == "" || cartResult.CSRF == "" {
		return // failsafe
	}
	collection := DB.Database("monitor").Collection("cloudaccs")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	queryTurbo := bson.M{"$set": bson.M{"turboCsrf": cartResult.CSRF}}
	queryBuybox := bson.M{"$set": bson.M{"buyboxCsrf": cartResult.CSRF}}

	if strings.Contains(cartResult.Method, "turbo") {
		_, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId}, queryTurbo)
		if err != nil {
			log.Println("Error updating buybox csrf", err)
		}
	} else {
		_, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId}, queryBuybox)
		if err != nil {
			log.Println("Error updating buybox csrf", err)
		}
	}
}

func GetAccounts() []structs.AmazonProfile {

	collection := DB.Database("monitor").Collection("cloudaccs")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	filter := bson.M{
		"active":  true,
		"running": true,
	}

	results, err := collection.Find(ctx, filter)
	var profiles = []structs.AmazonProfile{}
	if err != nil {
		log.Println(err)
		return profiles
	}
	if err = results.All(ctx, &profiles); err != nil {
		log.Println("GetAccounts:", err)
	}

	return profiles
}
func GetAccount(subId string) structs.AmazonProfile {
	collection := DB.Database("monitor").Collection("cloudaccs")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	filter := bson.M{
		"subscriptionID": subId,
		"running":        true,
	}

	result := collection.FindOne(ctx, filter)
	var profile = structs.AmazonProfile{}

	if err := result.Decode(&profile); err != nil {
		log.Println("GetAccount:", err, "subid:", subId)
	}
	return profile
}
func RemoveItem(subId string, sku string) bool {
	collection := DB.Database("monitor").Collection("cloudaccs")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	filter := bson.M{
		"subscriptionID": subId,
	}
	statement := bson.M{"$pull": bson.M{"items": sku}}
	result, err := collection.UpdateOne(ctx, filter, statement)

	if err != nil {
		log.Println("RemoveItem:", err)
		return false
	}
	return result.ModifiedCount == 1
}
func SaveCheckoutAnal(cr structs.CheckoutResult, acc structs.AmazonProfile) {
	collection := DB.Database("monitor").Collection("analytics")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	checkout := bson.D{
		{Key: "email", Value: acc.Nova_Email},
		{Key: "sku", Value: cr.Sku},
		{Key: "name", Value: cr.Item.Name},
		{Key: "itemprice", Value: cr.Price},
		{Key: "quantity", Value: "1"},
		{Key: "img", Value: cr.Item.Img},
		{Key: "acc", Value: acc.Acc_Email},
		// {Key: "order", Value: ""}, //na
		{Key: "site", Value: "Amazon"},
		{Key: "time", Value: cr.Timestamp},
		{Key: "purchasetotal", Value: cr.Price},
		{Key: "cloud", Value: "true"},
		{Key: "checkout_type", Value: cr.Method},
		{Key: "subscriptionID", Value: acc.SubscriptionID},
	}
	_, err := collection.InsertOne(ctx, checkout)
	if err != nil {
		log.Println("Error saving checkout analytics", err)
	}
}
func SaveCartAnal(cr structs.CartResult, acc structs.AmazonProfile) {
	collection := DB.Database("monitor").Collection("carts")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	cart := bson.D{
		{Key: "email", Value: acc.Nova_Email},
		{Key: "sku", Value: cr.Sku},
		{Key: "name", Value: cr.Item.Name},
		{Key: "quantity", Value: "1"},
		{Key: "acc", Value: acc.Acc_Email},
		{Key: "site", Value: "Amazon"},
		{Key: "time", Value: cr.Timestamp},
		{Key: "cloud", Value: "true"},
		{Key: "checkout_type", Value: cr.Method},
		{Key: "subscriptionID", Value: acc.SubscriptionID},
	}

	_, err := collection.InsertOne(ctx, cart)
	if err != nil {
		log.Println("Error saving cart analytics", err)
	}
}
func GetProducts(items map[string]structs.NovaItem) bool {
	collection := DB.Database("monitor").Collection("items")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	filter := bson.M{
		"priority": "1",
		"site":     "Amazon",
	}

	results, err := collection.Find(ctx, filter)
	var products = []structs.NovaItem{}
	if err != nil {
		log.Println(err)
		return false
	}
	if err = results.All(ctx, &products); err != nil {
		log.Println("GetProducts:", err)
	}
	for _, p := range products {
		items[p.Sku] = p
	}
	return true
}
func SetAccInactive(subId string) bool {
	collection := DB.Database("monitor").Collection("cloudaccs")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	inactivate := bson.M{"$set": bson.M{"active": false}}

	result, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId}, inactivate)
	if err != nil {
		log.Println("SetAccInactive:", err)
		return false
	}
	return result.ModifiedCount == 1
}
func SetNeedsUpdate(subId string, value string) bool {
	collection := DB.Database("monitor").Collection("cloudaccs")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	update := bson.M{"$set": bson.M{"needsUpdate": value}}

	result, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId}, update)
	if err != nil {
		log.Println("SetNeedsUpdate:", err)
		return false
	}
	return result.ModifiedCount == 1
}
func AddLog(subId string, accLog structs.AccountLog) int64 {
	collection := DB.Database("monitor").Collection("cloudaccs")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	now := time.Now().UTC()
	entry := bson.D{
		{Key: "type", Value: accLog.Type},
		{Key: "msg", Value: accLog.Message},
		{Key: "time", Value: gostrftime.Format("%m/%d/%y, %r", now)},
		{Key: "millis", Value: now.UnixMilli()},
	}
	query := bson.M{"$push": bson.M{"logs": bson.M{"$each": bson.A{entry},
		"$slice": 20,
		"$sort":  bson.M{"millis": -1},
	}}}

	result, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId}, query)
	if err != nil {
		log.Println("AddLog", err)
	}
	return result.ModifiedCount
}
func UpdateCookies(subId string, cookies string, sid string) bool {
	collection := DB.Database("monitor").Collection("cloudaccs")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	update := bson.M{"$set": bson.M{
		"cookieString": cookies,
		"sid":          sid,
	}}

	result, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId}, update)
	if err != nil {
		log.Println("UpdateSession:", err)
		return false
	}
	return result.ModifiedCount == 1
}

func UpdateAddressIdAndTurbo(subId string, addressID string, canTurbo bool) bool {
	collection := DB.Database("monitor").Collection("cloudaccs")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	update := bson.M{"$set": bson.M{
		"addressID": addressID,
		"canTurbo":  canTurbo,
	}}

	result, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId}, update)
	if err != nil {
		log.Println("UpdateAddressIdAndTurbo:", err)
		return false
	}
	return result.ModifiedCount == 1
}
func UpdateAddressId(subId string, addressId string) bool {
	collection := DB.Database("monitor").Collection("cloudaccs")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	update := bson.M{"$set": bson.M{
		"addressID": addressId,
	}}

	result, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId}, update)
	if err != nil {
		log.Println("UpdateSession:", err)
		return false
	}
	return result.ModifiedCount == 1
}
