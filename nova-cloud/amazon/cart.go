package amazon

import (
	"fmt"
	"log"
	"nova-cloud/nhttp"
	"nova-cloud/utils"
	"regexp"
	"strings"
	"time"

	"github.com/tidwall/gjson"
)

var regCartItem = regexp.MustCompile(`data-itemid=\\"(.*?)\\".*?data-itemtype=\\"active\\"`)

func ViewCart(c *nhttp.NhttpClient) (nhttp.NhttpResp, error) {
	reqUrl := "/gp/cart/ajax-update.html?cachebuster=" + fmt.Sprint(time.Now().UnixMilli())
	// if mode%2 == 0 {
	// 	reqUrl = "/gp/cart/view.html?ref_=nav_cart"
	// }
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "none"},
		{"sec-fetch-user", "?1"},
		{"sec-fetch-dest", "document"},
		{"upgrade-insecure-requests", "1"},
	}
	nreq := nhttp.NhttpReq{
		Url:     reqUrl,
		Method:  "GET",
		Headers: headers,
		// Mobile:     true,
		DecodeBody: true,
	}

	resp, err := c.DoReq(nreq)
	if err != nil {
		log.Println("View Cart Error:", err)
		return nhttp.NhttpResp{}, err
	}
	return resp, nil
}
func ClearCartItem(c *nhttp.NhttpClient, timestamp string, token string, requestID string, itemId string) (nhttp.NhttpResp, error) {
	reqUrl := "/gp/cart/ajax-update.html/ref=ox_sc_cart_actions_1"
	headers := [][]string{
		{"accept", "application/json, text/javascript, */*; q=0.01"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"sec-fetch-mode", "cors"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-user", "?1"},
		{"sec-fetch-dest", "empty"},
		{"upgrade-insecure-requests", "1"},
		{"x-aui-view", "Desktop"},
		{"x-requested-with", "XMLHttpRequest"},
		{"referer", "https://amazon.com/gp/cart/view.html?ref_=nav_cart"},
		// {"cookie", t.Account.CookieString},
	}
	data := [][]string{
		{"hasMoreItems", "true"},
		{"timeStamp", timestamp},
		{"token", token},
		{"requestID", requestID},
		{"closeAddonUpsell", "1"},
		{"submit.cart-actions", "1"},
		{"pageAction", "cart-actions"},
		{"actionPayload", `[{"type":"DELETE_START","payload":{"itemId":"` + itemId + `","list":"activeItems","relatedItemIds":[],"isPrimeAsin":false}}]`},
		{"displayedSavedItemNum", "0"},
	}
	nreq := nhttp.NhttpReq{
		Url:     reqUrl,
		Method:  "POST",
		Headers: headers,
		Data:    data,
		// Mobile:     true,
		DecodeBody: false,
	}
	resp, err := c.DoReq(nreq)
	if err != nil {
		return nhttp.NhttpResp{}, err
	}
	return resp, nil
}
func ClearCart(c *nhttp.NhttpClient) {
	// * Get cart
	cart, err := ViewCart(c)
	for i := 0; i < 10 && (err != nil || cart.Status != 200); i++ {
		utils.Delay(500)
		cart, err = ViewCart(c)
	}
	if err != nil || cart.Status != 200 {
		log.Println("Clear Cart Error:", err, "Status:", cart.Status)
		return
	}

	// * Get tokens
	requestID := utils.GetHtmlVal(cart.Body, "requestID")
	timestamp := utils.GetHtmlVal(cart.Body, "timeStamp")
	token := utils.GetHtmlVal(cart.Body, "token")

	if requestID == "" || timestamp == "" || token == "" {
		log.Println("Failed to parse cart tokens:", requestID, timestamp, token)
		return
	}
	if strings.Contains(cart.Body, "Your Amazon Cart is empty") {
		return
	}
	// body, found := utils.Between(cart.Body, `active-cart":`, `requestid"`)
	// if !found {
	// 	log.Println("Failed to parse cart items", cart.Body)
	// 	return
	// }

	start := strings.Index(cart.Body, `active-cart":`)
	cartStr := ""
	if start != -1 {
		cartStr = cart.Body[start:]
	}
	if cartStr == "" {
		items := gjson.Get(cart.Body, "features.desktop/active-cart.manipulations")

		if !items.Exists() {
			return
		}
		cartStr = items.Array()[0].String()
	}
	matches := regCartItem.FindAllStringSubmatch(cartStr, -1)
	for _, m := range matches {
		// log.Println("Clear Cart Item:", m[1])
		_, err := ClearCartItem(c, timestamp, token, requestID, m[1])
		if err != nil || cart.Status != 200 {
			log.Println("Clear Cart Item Error:", err, "Status:", cart.Status)
		}
		utils.Delay(utils.RandInt(50, 100))
	}
}
func (t *AmazonTask) ClearCart() {
	ClearCart(t.Client)
}
