package notifications

import (
	"log"
	"net/http"
	"net/url"
	"nova-cloud/structs"
	"os"
	"strings"
)

func PubCheckout(cr structs.CheckoutResult) bool {
	if cr.Sku == "B01EBAOO6A" || cr.Sku == "B07XJ8C8F5" || cr.Sku == "B0007L1VLO" || cr.Sku == "B071JM699B" || cr.Sku == "B07BDWD8B7" {
		return false // exclude test items
	}
	client := http.Client{}
	headers := [][]string{
		{"accept", "*/*"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"Origin", "novaauth.com"},
		{"Authorization", "Bearer " + os.Getenv("BEARER_TOKEN")},
	}
	data := [][]string{
		{"item_name", cr.Item.Name},
		{"price", cr.Price},
		{"sku", cr.Sku},
		{"version", "Full Cloud 2.1"},
		{"room", "success"},
		{"offerid", "sample"},
	}
	values := url.Values{}
	for k := range data {
		values.Add(data[k][0], data[k][1])
	}

	url := os.Getenv("PUBLIC_CHECKOUT_WEBHOOK_URL")
	if url == "" {
		return false
	}
	req, _ := http.NewRequest("POST", url, strings.NewReader(values.Encode()))

	for k := range headers {
		req.Header.Add(headers[k][0], headers[k][1])
	}
	resp, err := client.Do(req)
	if err != nil {
		log.Println("pub success err:", err)
		return false
	}
	defer resp.Body.Close()
	return resp.StatusCode == 200
}
