package amazon

import (
	"nova-cloud/nhttp"
	"nova-cloud/structs"
	"nova-cloud/utils"
	"regexp"
	"strings"
	"time"
)

var regPlaceOrder = regexp.MustCompile(`name=\"place-order\".*action=\"(.*?)\"`)

/*func (t *AmazonTask) turboInitGoated() structs.CartResult {
	method := "cart-turbo-goated" //define name for method
	// reqUrl := `/checkout/initiate?buyNow=1&ref=dp_ma_buy_now&addressID=` + t.Account.AddressID + `&clientId=primewardrobe&temporaryAddToCart=1&offerListing.1=` + t.OfferId + `&asin.1=` + t.Sku + `&quantity.1=1&addressID=` + t.Account.AddressID
	reqUrl := `/checkout/initiate?buyNow=1&ref=dp_ma_buy_now&addressID=504443309003&clientId=primewardrobe&temporaryAddToCart=1&offerListing.1=` + t.OfferId + `&asin.1=` + t.Sku + `&quantity.1=1&addressID=504443309003`
	refUrl := "https://www.amazon.com/gp/buyagain?_encoding=UTF8&ref_=ox_sc_to_ba" //amzn + `/gp/product/` + t.Sku + `/ref=` + getRandReferer()
	headers := [][]string{
		{"sec-fetch-mode", "cors"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-dest", "empty"},
		{"referer", refUrl},
		// {"cookie", t.Account.CookieString},
		{"x-requested-with", "XMLHttpRequest"},
		{"x-amz-checkout-csrf-token", t.Account.Sid},
		{"x-amz-checkout-entry-referer-url", refUrl},
		{"x-amz-support-custom-signin", "1"},
		{"x-amz-turbo-checkout-dp-url", refUrl},
	}
	body := [][]string{
		{"isAsync", "1"},
		{"addressID", t.Account.AddressID},
	}
	nreq := &nhttp.NhttpReq{
		Url:        reqUrl,
		Method:     "POST",
		Headers:    headers,
		Data:       body,
		DecodeBody: true,
	}
	resp, err := t.Client.DoReq(*nreq)
	return t.getTurboResult(resp, method, err)
}*/

func (t *AmazonTask) turboInit() structs.CartResult {
	method := "cart-turbo-POST"
	reqUrl := getTurboInitUrl(t.Account.Sid, t.Sku, t.OfferId)
	refUrl := amzn + `/gp/product/` + t.Sku + `/ref=` + getRandReferer()

	data := [][]string{
		{"isAsync", "1"},
		{"addressID", t.Account.AddressID},
		{"offerListing.1", t.OfferId},
		{"asin.1", t.Sku},
		{"quantity.1", "1"},
	}

	headers := [][]string{
		// {"sec-fetch-mode", "cors"},
		// {"sec-fetch-site", "same-origin"},
		// {"sec-fetch-dest", "empty"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"x-requested-with", "XMLHttpRequest"},
		{"referer", refUrl},
		{"x-amz-checkout-csrf-token", t.Account.Sid},
		{"x-amz-checkout-entry-referer-url", refUrl},
		{"x-amz-support-custom-signin", "1"},
		{"x-amz-turbo-checkout-dp-url", refUrl},
	}

	nreq := &nhttp.NhttpReq{
		Url:        reqUrl,
		Method:     "POST",
		Headers:    headers,
		Data:       data,
		DecodeBody: true,
	}

	resp, err := t.Client.DoReq(*nreq)
	return t.getTurboResult(resp, method, err)
}
func (t *AmazonTask) turboCheckout(cartResult structs.CartResult) structs.CheckoutResult {
	method := "co-turbo-og"
	// hostPages := []string{
	// 	"detail",
	// 	"buyagain",
	// 	"wishlist",
	// }
	reqUrl := cartResult.TurboPlace
	if reqUrl == "" {
		reqUrl = `/checkout/spc/place-order?ref_=chk_spc_placeOrder&referrer=spc&pid=` + cartResult.Pid + `&pipelineType=turbo&clientId=retailwebsite&temporaryAddToCart=1&devicestring-override=Browser-SmartPhone&hostPage=buyagain`
		// hostPage := hostPages[rand.Intn(len(hostPages))]

		// urls := []string{
		// 	`/checkout/spc/place-order?ref_=chk_spc_placeOrder&_srcRID=` + cartResult.Rid + `&clientId=retailwebsite&pipelineType=turbo&pid=` + cartResult.Pid + `&hostPage=` + hostPage,
		// 	`/checkout/spc/place-order?ref_=chk_spc_placeOrder&referrer=spc&pid=` + cartResult.Pid + `&pipelineType=turbo&clientId=retailwebsite&temporaryAddToCart=1` + `&hostPage=` + hostPage,
		// }
		// reqUrl = urls[utils.RandInt(0, len(urls)-1)]
	}
	headers := [][]string{
		{"content-type", "application/x-www-form-urlencoded"},
		{"x-requested-with", "XMLHttpRequest"},
		{"x-amz-checkout-entry-referer-url", `https://www.amazon.com/gp/product/` + t.Sku + `/ref=crt_ewc_title_oth_1?ie=UTF8&psc=1&smid=ATVPDKIKX0DER`},
		{"anti-csrftoken-a2z", cartResult.CSRF},
		{"x-amz-checkout-csrf-token", t.Account.Sid},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "POST",
		Headers:         headers,
		DecodeBody:      true,
		FollowRedirects: true,
	}
	resp, err := t.Client.DoReq(*nreq)
	return t.getCheckoutResult(resp, method, cartResult, err)
}
func (t *AmazonTask) getTurboResult(resp nhttp.NhttpResp, method string, err error) structs.CartResult {
	if err != nil {
		t.tlog("Turbo["+method+"] Error:", err)
		return structs.CartResult{Success: false, Error: err, Method: method, StatusCode: resp.Status}
	}

	captcha := strings.Contains(resp.Body, "characters you see")
	price := "0"
	placeOrder := ""
	pid, pidFound := utils.Between(resp.Body, "checkout/spc?pid=", "&pipeline")
	rPrice := regPrice.FindStringSubmatch(resp.Body)
	if len(rPrice) > 1 {
		price = strings.Replace(strings.TrimSpace(rPrice[2]), "$", "", -1)
	}
	if len(pid) != 19 || !pidFound {
		return structs.CartResult{Success: false, Method: method, Captcha: captcha, StatusCode: resp.Status}
	}
	rLink := regPlaceOrder.FindStringSubmatch(resp.Body)
	if len(rLink) > 1 {
		placeOrder = strings.Replace(rLink[1], "&amp;", "&", -1)
	}
	csrf := utils.GetHtmlVal(resp.Body, "anti-csrftoken-a2z")
	if csrf != "" {
		t.Account.TurboCsrf = csrf
	} else {
		csrf = t.Account.TurboCsrf
	}

	return structs.CartResult{
		Success:    true,
		Sku:        t.Sku,
		Price:      price,
		Pid:        pid,
		Rid:        resp.GetHeader("X-Amz-Rid"),
		CSRF:       csrf,
		Method:     method,
		TurboPlace: placeOrder,
		StatusCode: resp.Status,
		Captcha:    captcha,
		Timestamp:  time.Now().UnixMilli(),
	}
}
func getTurboInitUrl(sid string, sku string, offerId string) string {
	ref := []string{
		"dp_start-bbf_1_glance_buyNow_1-0",
		"dp_start-bbf_1_glance_buyNow_2-1",
		"dp_start-bbf_1_glance_buyNow_3-2",
		"pd_bap_m_rp_bn_2_buyNow_3-1",
		"pd_bap_d_rp_bn_1_buyNow_7-3",
		"pd_bap_m_rp_bn_1_buyNow_6-3",
	}
	referer := []string{
		"detail",
		"buyagain",
		"wishlist",
	}
	refSelection := utils.RandInt(0, len(ref)-1)
	device := "Browser-SmartPhone"
	if utils.RandInt(0, 1) == 0 {
		device = "App-SmartPhone"
	}

	url := `/checkout/turbo-initiate?ref_=` + ref[refSelection] + `&referrer=` + referer[utils.RandInt(0, len(referer)-1)] + `&pipelineType=turbo&clientId=retailwebsite`

	switch refSelection {
	case 0:
		url += "&weblab=RCX_CHECKOUT_TURBO_DESKTOP_PRIME_87783&temporaryAddToCart=1"
	case 1:
		url += `&devicestring-override=` + device + `&pageSessionId=` + sid + `&temporaryAddToCart=1`
	case 2:
		url += `&pageSessionId=` + sid + `&temporaryAddToCart=1`
	case 3:
		url += `&devicestring-override=` + device + `&pageSessionId=` + sid + `&temporaryAddToCart=1&discoveredAsins.0=` + sku
	}

	return url
}

// Deprecated
// func (task *AmazonTask) turboCheckoutDecoup(cartResult structs.CartResult) structs.CheckoutResult {
// 	method := "co-turbo-decoup"
// 	reqUrl := "/gp/buy/spc/handlers/static-submit-decoupled.html?csrfToken=" + url.QueryEscape(cartResult.CSRF) + "&purchaseID=" + cartResult.Pid + "&forcePlaceOrder=" + url.QueryEscape("Place this duplicate order") + "&pipelineType=spc"
// 	headers := [][]string{
// 		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
// 		{"content-type", "application/x-www-form-urlencoded"},
// 		{"sec-fetch-mode", "cors"},
// 		{"sec-fetch-site", "same-origin"},
// 		{"sec-fetch-dest", "empty"},
// 		{"referer", "https://www.amazon.com/gp/buy/spc/handlers/display.html?hasWorkingJavascript=1"},
// 		{"cookie", task.Account.CookieString},
// 	}

// 	client := nhttp.Newnhttp(task.getProxy(), true)
// 	nreq := &nhttp.NhttpReq{
// 		Url:     reqUrl,
// 		Method:  "GET",
// 		Headers: headers,
// 	}
// 	resp, err := client.Make(*nreq)
// 	return task.getCheckoutResult(resp, method, cartResult, err)
// }

// func (t *AmazonTask) turboCheckoutPrime(cartResult structs.CartResult) structs.CheckoutResult {
// 	method := "co-turbo-prime" //define name for method
// 	// reqUrl := `/checkout/spc/place-order?pid=` + cartResult.Pid + `&pipelineType=spc&clientId=primewardrobe`
// 	reqUrl := `/checkout/spc/place-order?ref_=chk_spc_placeOrder&referrer=spc&pid=` + cartResult.Pid + `&pipelineType=turbo&clientId=retailweprimewardrobebsite&temporaryAddToCart=1&devicestring-override=Browser-SmartPhone&hostPage=buyagain`
// 	headers := [][]string{
// 		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
// 		{"content-type", "application/x-www-form-urlencoded"},
// 		{"sec-fetch-mode", "cors"},
// 		{"sec-fetch-site", "same-origin"},
// 		{"sec-fetch-dest", "empty"},
// 		{"upgrade-insecure-requests", "1"},
// 		{"x-requested-with", "XMLHttpRequest"},
// 		{"referer", "https://www.amazon.com/gp/buy/spc/handlers/display.html?hasWorkingJavascript=1"},
// 	}

// 	nreq := &nhttp.NhttpReq{
// 		Url:             reqUrl,
// 		Method:          "POST",
// 		Headers:         headers,
// 		DecodeBody:      true,
// 		FollowRedirects: true,
// 	}
// 	resp, err := t.Client.DoReq(*nreq)
// 	return t.getCheckoutResult(resp, method, cartResult, err)
// }
