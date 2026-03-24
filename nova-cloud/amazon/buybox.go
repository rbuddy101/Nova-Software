package amazon

import (
	"fmt"
	"nova-cloud/nhttp"
	"nova-cloud/structs"
	"nova-cloud/utils"
	"strings"
	"time"
)

func (t *AmazonTask) buybox(mode int) structs.CartResult {
	method := "cart-buybox"
	reqUrl := "/gp/product/handle-buy-box/ref=dp_start-bbf_1_glance"
	refUrl := amzn + `/gp/product/` + t.Sku + `/ref=` + getRandReferer()

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"content-type", "application/x-www-form-urlencoded"},
		// {"sec-fetch-mode", "cors"},
		// {"sec-fetch-site", "same-origin"},
		// {"sec-fetch-dest", "empty"},
		{"referer", refUrl},
	}
	data := [][]string{
		{"offerListingID", t.OfferId},
		{"ASIN", t.Sku},
		{"merchantID", "ATVPDKIKX0DER"},
		{"isMerchantExclusive", "0"},
		{"session-id", t.Account.Sid},
		{"rsid", t.Account.Sid},
		{"quantity", "1"},
		{"submit.buy-now", "Submit"},
		{"usePrimeHandler", "0"},
	}
	if mode == 1 {
		method = "cart-portal"
		reqUrl = "/gp/checkoutportal/enter-checkout.html/ref=dp_mw_buy_now"
		headers = append(headers, [][]string{{"referrer-policy", "strict-origin-when-cross-origin"}}...)
		data = [][]string{
			{"asin", t.Sku},
			{"sessionID", t.Account.Sid},
			{"offeringID", t.OfferId},
			{"buyNow", "1"},
			{"quantity", "1"},
			{"usePrimeHandler", "0"},
		}
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "POST",
		Headers:         headers,
		Data:            data,
		DecodeBody:      true,
		FollowRedirects: true,
	}
	resp, err := t.Client.DoReq(*nreq)

	businessOrder := strings.Contains(resp.Body, "businessorder")
	if businessOrder {
		return t.getBusinessData(method)
	}

	return t.getAtcResult(resp, method, err)
}
func (t *AmazonTask) buyboxNew() structs.CartResult {
	method := "cart-buybox-new"
	reqUrl := "/gp/product/handle-buy-box?offerListingID=" + t.OfferId + "&session-id=" + t.Account.Sid + "&ASIN=" + t.Sku + "&rsid=" + t.Account.Sid + "&submit.buy-now=Submit&asin.1=" + t.Sku + "&quantity.1=1&itemCount=1&ctaDeviceType=desktop&ctaPageType=detail&viewID=glance&usePrimeHandler=0&quantity=1"

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		// {"sec-fetch-mode", "cors"},
		// {"sec-fetch-site", "same-origin"},
		// {"sec-fetch-dest", "empty"},
		{"referer", amzn + `/gp/product/` + t.Sku + `/ref=` + getRandReferer()},
	}

	nreq := &nhttp.NhttpReq{
		Url:        reqUrl,
		Method:     "GET",
		Headers:    headers,
		DecodeBody: true,
	}
	resp, err := t.Client.DoReq(*nreq)

	businessOrder := strings.Contains(resp.Body, "businessorder")
	if businessOrder {
		return t.getBusinessData(method)
	}

	return t.getAtcResult(resp, method, err)
}
func (t *AmazonTask) buyboxCheckout(cartResult structs.CartResult) structs.CheckoutResult {
	method := "co-buybox"
	reqUrl := "/gp/buy/spc/handlers/static-submit-decoupled.html/ref=ox_spc_place_order?ie=UTF8&hasWorkingJavascript="
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"},
		{"content-type", "application/x-www-form-urlencoded"},
		// {"sec-fetch-mode", "cors"},
		// {"sec-fetch-site", "same-origin"},
		// {"sec-fetch-dest", "empty"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", amzn + "/gp/buy/spc/handlers/display.html?hasWorkingJavascript=1"},
	}
	//todo: maybe check for shipping options like client does
	data := [][]string{
		{"csrfToken", cartResult.CSRF},
		{"purchaseID", cartResult.Pid},
		// {"needsThirdPartyRedirect", "0"},
		// {"order0", "next-1dc"},
		// {"currentshippingspeed", "next-1dc"},
		// {"previousShippingSpeed0", "next-1dc"},
		{"concealment-item-message", "Ship in Amazon packaging selected"},
		{"purchaseTotal", fmt.Sprint(cartResult.Price)},
		{"purchaseTotalCurrency", "USD"},
		// {"needsAipsRedirect", "0"},
		// {"requiresUpfrontCharge", ""},
		// {"forcePlaceOrder", "Place this duplicate order"},
		{"hasWorkingJavascript", "1"},
		{"placeYourOrder1", "1"},
	}

	nreq := &nhttp.NhttpReq{
		Url:        reqUrl,
		Method:     "POST",
		Headers:    headers,
		Data:       data,
		DecodeBody: true,
	}
	resp, err := t.Client.DoReq(*nreq)
	return t.getCheckoutResult(resp, method, cartResult, err)
}
func (t *AmazonTask) checkoutDecoupGet(cartResult structs.CartResult) structs.CheckoutResult {
	method := "co-normal-get"
	// reqUrl := "/gp/buy/spc/handlers/static-submit-decoupled.html"
	reqUrl := "/gp/buy/spc/handlers/place-your-decoupled-order.html"
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "none"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", amzn + "/gp/cart/view.html?ref_=nav_cart"},
	}

	nreq := &nhttp.NhttpReq{
		Url:        reqUrl,
		Method:     "GET",
		Headers:    headers,
		DecodeBody: true,
	}
	resp, err := t.Client.DoReq(*nreq)
	return t.getCheckoutResult(resp, method, cartResult, err)
}

func (t *AmazonTask) getAtcResult(resp nhttp.NhttpResp, method string, err error) structs.CartResult {
	if err != nil {
		t.tlog("Buybox["+method+"] Error:", err)
		return structs.CartResult{Success: false, Error: err, Method: method, StatusCode: resp.Status}
	}
	captcha := strings.Contains(resp.Body, "characters you see")
	pid := utils.GetHtmlVal(resp.Body, "purchaseID")
	price := strings.Replace(utils.GetHtmlVal(resp.Body, "purchaseTotal"), "$", "", -1)
	csrf := utils.GetHtmlVal(resp.Body, "csrfToken")

	if len(pid) != 19 || price == "0" || !strings.Contains(resp.Body, t.Sku) {
		return structs.CartResult{Success: false,
			Method:     method,
			Captcha:    captcha,
			PrimePopup: strings.Contains(resp.Body, "Complete your Amazon Prime sign up") || strings.Contains(resp.Body, "prime-nothanks"),
			StatusCode: resp.Status,
		}
	}
	if csrf != "" {
		t.Account.BuyboxCsrf = csrf
	} else {
		csrf = t.Account.BuyboxCsrf
	}
	return structs.CartResult{
		Success:    true,
		Captcha:    captcha,
		Sku:        t.Sku,
		Item:       t.Item,
		Price:      price,
		Pid:        pid,
		Rid:        resp.GetHeader("X-Amz-Rid"),
		CSRF:       csrf,
		Method:     method,
		StatusCode: resp.Status,
		Timestamp:  time.Now().UnixMilli(),
	}
}

func (t *AmazonTask) getBusinessData(method string) structs.CartResult {
	reqUrl := "/gp/buy/shared/handlers/async-continue.html"

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"content-type", "application/x-www-form-urlencoded"},
		// {"sec-fetch-mode", "cors"},
		// {"sec-fetch-site", "same-origin"},
		// {"sec-fetch-dest", "empty"},
		{"x-amz-checkout-transition", "ajax"},
		{"x-amz-checkout-type", "spp"},
		{"x-requested-with", "XMLHttpRequest"},
		{"referer", "https://www.amazon.com/gp/buy/businessorder/handlers/display.html?hasWorkingJavascript=1"},
	}
	data := [][]string{
		{"cofConfigurationId", "configurationId"},
		{"asiabApprovalsMetricBackToApprovalFields", ""},
		{"abApprovalsMetricApprovalFieldsRenderedDuringTrueSpc", ""},
		{"hasWorkingJavascript", "1"},
		{"isClientTimeBased", "1"},
		{"remote", "1"},
		{"handler", "/gp/buy/businessorder/handlers/continue.html"},
	}
	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "POST",
		Headers:         headers,
		Data:            data,
		DecodeBody:      true,
		FollowRedirects: true,
	}
	resp, err := t.Client.DoReq(*nreq)
	resp.Body = strings.Replace(resp.Body, "\\\"", "\"", -1)
	return t.getAtcResult(resp, method+"biz", err)
}
