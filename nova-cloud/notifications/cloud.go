package notifications

import (
	"encoding/json"
	"log"
	"net/http"
	"net/url"
	db "nova-cloud/database"
	"nova-cloud/structs"
	"os"
	"strings"
)

func CloudLog(acc structs.AmazonProfile, alog structs.AccountLog) bool {
	// * log to db
	db.AddLog(acc.SubscriptionID, alog)

	client := http.Client{}
	headers := [][]string{
		{"accept", "*/*"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"Origin", "novaauth.com"},
		{"Authorization", "Bearer " + os.Getenv("BEARER_TOKEN")},
	}
	bytes, err := json.Marshal(alog)
	if err != nil {
		log.Println("cloud event json err:", err)
		return false
	}
	data := [][]string{
		{"nova_email", acc.Nova_Email},
		{"subscriptionID", acc.SubscriptionID},
		{"type", "cloud-event"},
		{"event", string(bytes)},
	}
	values := url.Values{}
	for k := range data {
		values.Add(data[k][0], data[k][1])
	}

	url := os.Getenv("CLOUD_ACCOUNT_BROADCASTER_URL")
	if url == "" {
		return false
	}
	req, _ := http.NewRequest("POST", url, strings.NewReader(values.Encode()))

	for k := range headers {
		req.Header.Add(headers[k][0], headers[k][1])
	}
	resp, err := client.Do(req)
	if err != nil {
		log.Println("cloud event err:", err)
		return false
	}
	return resp.StatusCode == 200
}
