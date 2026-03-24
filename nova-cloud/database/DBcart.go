package database

import (
	"context"
	"log"
	"nova-cloud/structs"
	"time"

	"go.mongodb.org/mongo-driver/bson"
)

func SaveCart(subId string, cartResult structs.CartResult) {

	if subId == "" || !cartResult.Success {
		return // failsafe
	}
	collection := DB.Database("monitor").Collection("cloudaccs")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	findExisting := bson.M{
		"subscriptionID": subId,
		"carts.sku":      cartResult.Sku,
	}

	find := collection.FindOne(ctx, findExisting)
	if find.Err() != nil {
		_, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId}, bson.M{"$push": bson.M{"carts": bson.D{
			{Key: "sku", Value: cartResult.Sku},
			{Key: "rid", Value: cartResult.Rid},
			{Key: "pid", Value: cartResult.Pid},
			{Key: "method", Value: cartResult.Method},
			{Key: "price", Value: cartResult.Price},
			{Key: "timestamp", Value: cartResult.Timestamp},
		}}})
		if err != nil {
			log.Println("Error updating cart", err)
		}
	} else {
		cunt := bson.M{"$set": bson.D{
			{Key: "carts.$.sku", Value: cartResult.Sku},
			{Key: "carts.$.rid", Value: cartResult.Rid},
			{Key: "carts.$.pid", Value: cartResult.Pid},
			{Key: "carts.$.method", Value: cartResult.Method},
			{Key: "carts.$.price", Value: cartResult.Price},
			{Key: "carts.$.timestamp", Value: cartResult.Timestamp},
		}}
		_, err := collection.UpdateOne(ctx, bson.M{"subscriptionID": subId, "carts.sku": cartResult.Sku}, cunt)
		if err != nil {
			log.Println("Error adding cart", err)
		}
	}
}
func GetCart(subId string, sku string) structs.SavedCart {

	collection := DB.Database("monitor").Collection("cloudaccs")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	findExisting := bson.M{
		"subscriptionID": subId,
		"carts.sku":      bson.M{"$eq": sku},
	}

	var acc = structs.AmazonProfile{}
	find := collection.FindOne(ctx, findExisting)

	if find.Err() != nil {
		return structs.SavedCart{}
	}
	err := find.Decode(&acc)
	if err != nil {
		log.Println("GetCart:", err)
		return structs.SavedCart{}
	}
	for x := range acc.Carts {
		cart := acc.Carts[x]
		if cart.Sku == sku {
			if time.Since(time.Unix(cart.Timestamp/1000, 0)).Hours() >= 12 {
				RemoveCart(subId, sku)
				return structs.SavedCart{}
			}
			return cart
		}
	}
	return structs.SavedCart{}
}
func RemoveCart(subId string, sku string) bool {
	collection := DB.Database("monitor").Collection("cloudaccs")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	filter := bson.M{
		"subscriptionID": subId,
	}
	statement := bson.M{"$pull": bson.M{"carts": bson.M{"sku": sku}}}
	result, err := collection.UpdateOne(ctx, filter, statement)

	if err != nil {
		log.Println("RemoveCart:", err)
		return false
	}
	return result.ModifiedCount == 1
}
func ClearAllOldCarts() bool {
	collection := DB.Database("monitor").Collection("cloudaccs")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	statement := bson.M{"$pull": bson.M{"carts": bson.M{"timestamp": bson.M{"$lt": time.Now().UnixMilli() - 12*60*60*1000}}}}
	_, err := collection.UpdateMany(ctx, bson.M{}, statement)

	if err != nil {
		log.Println("ClearAllOldCarts:", err)
		return false
	}
	return true
}
