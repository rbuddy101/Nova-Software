package amazon

import (
	"log"
	"nova-cloud/nhttp"
	"nova-cloud/structs"

	"github.com/tidwall/gjson"
)

//todo: ensure this will work for multiple orders and orders with multiple items
func (t *AmazonTask) GetOrderDetails() (structs.OrderDetails, error) {
	resp, err := t.getOrderDetails()
	if err != nil {
		return structs.OrderDetails{}, err
	}
	var orderDetails structs.OrderDetails
	jsonItems := gjson.Get(resp.Body, "items")
	log.Println(t.Sku)

	jsonItems.ForEach(func(key, value gjson.Result) bool {
		//check pid too?
		// check cancelled
		details := gjson.GetMany(value.String(), "asin", "orderId", "deliveryEstimate")
		log.Println(details)
		if details[0].String() != t.Sku {
			return true
		}
		orderDetails = structs.OrderDetails{
			OrderId:          details[1].String(),
			DeliveryEstimate: details[2].String(),
		}
		return true // dont return false incase we have multiple items
	})
	return orderDetails, nil
}
func (t *AmazonTask) getOrderDetails() (nhttp.NhttpResp, error) {
	//https://www.amazon.com/hz/contact-us/foresight/ajax/items/hubgateway?page=1&keyword=&ordersPerPage=6
	reqUrl := "/hz/contact-us/foresight/ajax/items/hubgateway?page=1&keyword=&ordersPerPage=6"
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "none"},
		{"sec-fetch-user", "?1"},
		{"sec-fetch-dest", "document"},
		{"upgrade-insecure-requests", "1"},
		{"cookie", t.Account.CookieString},
	}
	nreq := nhttp.NhttpReq{
		Url:        reqUrl,
		Method:     "GET",
		Headers:    headers,
		DecodeBody: true,
		// GetCookies: true,
	}
	resp, err := t.Client.DoReq(nreq)
	if err != nil {
		return nhttp.NhttpResp{}, err
	}
	return resp, nil
}
