package database

import (
	"context"
	"log"
	"time"

	"go.mongodb.org/mongo-driver/bson"
)

type CloudIP struct {
	SubscriptionID string `bson:"subscriptionID"`
	InUse          bool   `bson:"inuse"`
	IP             string `bson:"ip"`
}

func UseCloudIP(subId string, proxy string) bool {
	collection := DB.Database("monitor").Collection("cloudips")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	update := bson.M{"$set": bson.M{
		"subscriptionID": subId,
		"inuse":          true,
	}}

	result, err := collection.UpdateOne(ctx, bson.M{"ip": proxy}, update)
	if err != nil {
		log.Println("UseCloudIP:", err)
		return false
	}
	return result.ModifiedCount == 1
}
func GetCloudIP(subId string) string {
	collection := DB.Database("monitor").Collection("cloudips")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	find := bson.M{
		"subscriptionID": subId,
		"inuse":          true,
	}

	result := CloudIP{}
	err := collection.FindOne(ctx, find).Decode(&result)
	if err != nil {
		return ""
	}

	return result.IP
}
func GetUnusedCloudIP() string {
	collection := DB.Database("monitor").Collection("cloudips")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	find := bson.M{
		"inuse": false,
	}

	result := CloudIP{}
	err := collection.FindOne(ctx, find).Decode(&result)
	if err != nil {
		return ""
	}

	return result.IP
}
