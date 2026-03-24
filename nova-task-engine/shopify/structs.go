package shopify

import "nova-task-engine/nhttp"

type ShopifyTask struct {
	Acc_Email    string             `json:"acc_email"`
	Acc_Pass     string             `json:"acc_pass"`
	CookieString string             `json:"cookieString"`
	Webhook      string             `json:"webhook"`
	Id           string             `json:"id"`
	Client       *nhttp.NhttpClient `json:"client"`
	Proxies      []string           `json:"proxies"`
	Domain       string             `json:"domain"`
	GraphQLData  *GraphQLData       `json:"graphQLData"`
	ProductId    string             `json:"productId"`
	VariantId    string             `json:"variantId"` // Can be found by doing <product_link>.json
	Sizes        map[string]string  `json:"sizes"`
	UseAccount   bool               `json:"useAccount"`
	Attempts     int                `json:"attempts"`
	Delay        int                `json:"delay"`
	Item         ShopifyItem        `json:"item"`
}

type GraphQLData struct {
	CartId             string `json:"cartId"`             //seems to be encrypted, might need to use browser to get, found as production.cartId in localstorage in browser and used for most requests. Need to go to a product page for it to generate
	MerchandiseId      string `json:"merchandiseId"`      // see notes
	ShopifyAccessToken string `json:"shopifyAccessToken"` // static for each sites (it seems)
	CheckoutId         string `json:"checkoutId"`         // from _landing_page cookie, or request used in notes
}

type LocalStorageItem struct {
	Name  string `json:"name"`
	Value string `json:"value"`
}

type ShopifySession struct {
	CookieString      string             `json:"cookieString"`
	LocalStorageItems []LocalStorageItem `json:"localStorageItems"`
}

type ShopifyRestock struct {
	Items []ShopifyItem `json:"items"`
}

type ShopifyItem struct {
	Name string `json:"name"`
	Id   string `json:"id"`
	Size string `json:"size"`
}

type ShopfyCheckoutResult struct {
	Success    bool   `json:"success"`
	Error      error  `json:"error"`
	Carted     bool   `json:"carted"`
	StepFailed string `json:"stepFailed"`
}
