package structs

type Hook struct {
	ItemName string `json:"item_name"`
	Sku      string `json:"sku"`
	Price    string `json:"purchase_total"`
	Method   string `json:"checkout_type"`
	Site     string `json:"site"`
	Time     int64  `json:"time"`
}
