package amazon

import (
	"io/ioutil"
	"log"
	"nova-cloud/nhttp"
	"nova-cloud/structs"
	"nova-cloud/utils"
	"regexp"
	"strconv"
	"strings"
)

func (t *AmazonTask) TestAccount() structs.TestResult {
	testResult := testAtc(t.Client, t.Account.Sid, t.Account.AddressID, t.Account.CanTurbo)

	// * Clear cart for any items stuck in cart
	go ClearCart(t.Client)

	t.tlog("Test Result: ", testResult.Success, "Msg:", testResult.Message)
	return testResult
}

func TestSession(loginResult LoginResult, addressId string, canTurbo bool) structs.TestResult {
	var testResult structs.TestResult
	var homeTest = false
	// * Get home page to kinda reset the session
	for i := 0; i < 3 && !homeTest; i++ {
		homeTest = testHome(loginResult.Client)
		utils.Delay(250)
	}
	//testSessionReq(loginResult.Client)
	testResult = testAtc(loginResult.Client, loginResult.Sid, addressId, canTurbo)

	// * Clear cart for any items stuck in cart
	go ClearCart(loginResult.Client)

	log.Println("Initial Test Result: ", testResult.Success, "Sid:", testResult.Sid, "Msg:", testResult.Message)

	return testResult

	// * This is mainly to check for dogs, but usally is a bad test
	// testCart, _ := ViewCart(loginResult.Client)

	// for i := 0; i < 3 && testCart.Status != 200; i++ {
	// 	if testCart.Status == 503 {
	// 		return structs.TestResult{Success: false, Message: "Account soft banned/dogged"}
	// 	} else if testCart.Status != 200 {
	// 		return structs.TestResult{Success: false, Message: "Web error, status: " + strconv.Itoa(testCart.Status)}
	// 	}
	// 	utils.Delay(250)
	// 	testCart, _ = ViewCart(loginResult.Client)
	// }

	// TODO: this will be needed once full login version is live
	// sid, found := utils.Between(testResult.Cookies, "session-id=", ";")
	// if !found {
	// 	return structs.TestResult{Success: false, Message: "Could not find session-id"}
	// }
	// testResult.Cookies = testResult.Cookies
	// testResult.Sid = sid

	return testResult
}
func testAtc(c *nhttp.NhttpClient, sid string, addressId string, canTurbo bool) structs.TestResult {
	items := []structs.NovaItem{
		{
			Sku:     "B07BDWD8B7",
			OfferId: "LAQgGLntWjmSw00RQFoxmn1Hm8hqydm%2BbMrOohLnHqbgtMjbXoCtvThYhpnTGe8I5u16nSXNkRlps%2BtLYTxd%2F%2BOi6ZGc1hn7MyNplMq2DqRVOnZ6sO0oWWPeHNGPmJVMq89YvNTHSb7fuN8AsTsYVg%3D%3D",
		},
		{
			Sku:     "B085M66LH1",
			OfferId: "R4yNla%2FL9ua1UUTqZJGzKnY8lTrMzn9DXtF2%2FN73RuCS3AD2S%2BmSYNuvkXvVp3VtdSmBgAgTZaI2vjmLmCgDi4JFND%2BhCLU6agwof3SnTjBa6LLNnAicv%2BuVRCBsKEngXJppX6u5LGLD7%2FSAlTHZ8w%3D%3D",
		},
		{
			Sku:     "B07XKF5RM3",
			OfferId: "hJXwW9X2qaMQWpkSigdv1N17mp%2FUq0S6HZCZuY3J7t8wJw9G8xVGmDy2qCQY9pBOTMv51zIjvzGK18Nd5d945ACm3plbDlUX%2BoceHacz2rjOM%2F0eVd0IURdMejlgTx9O50iqfoineZMFPTPeV1MHcA%3D%3D",
		},
		{
			Sku:     "B07XJ8C8F5",
			OfferId: "EoHqkRo2K7EIwK8eCqZmpNtaBg0kxBhIn9%2FVeVNH1u9H%2FEkUBl6C21%2BjnUYvdqEFfxN2tpW%2B7k%2Bj8RORUdZLh%2BaqICpgP0srL6Z%2FIpB2bYYs%2FqfF2tgUOodEVyxkl0WJWeojFGRbWumJ2y1ff1M25Q%3D%3D",
		},
	}

	// * Test buybox
	bb := structs.TestResult{}
	for i := 0; i < 5 && !bb.Success; i++ {
		item := items[utils.RandInt(0, len(items)-1)]
		bb = testBuybox(c, item, sid)
		// log.Println(bb)
		utils.Delay(300)
	}
	// if !bb.Success {
	// 	return bb
	// }

	if !canTurbo {
		return bb
	}

	// * Test turbo
	t := structs.TestResult{}
	for i := 0; i < 5 && !t.Success; i++ {
		item := items[utils.RandInt(0, len(items)-1)]
		t = testTurboInit(c, item, sid, addressId)
		// log.Println(t)
		utils.Delay(300)
	}
	if !t.Success && bb.Success {
		return bb
	}
	return t
}
func testBuybox(c *nhttp.NhttpClient, item structs.NovaItem, sid string) structs.TestResult {
	reqUrl := "/gp/checkoutportal/enter-checkout.html/ref=dp_mw_buy_now"
	// reqUrl := "/gp/product/handle-buy-box/ref=dp_start-bbf_1_glance"
	refUrl := amzn + `/gp/product/` + item.Sku + `/ref=` + getRandReferer()

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"content-type", "application/x-www-form-urlencoded"},
		// {"sec-fetch-mode", "cors"},
		// {"sec-fetch-site", "same-origin"},
		// {"sec-fetch-dest", "empty"},
		{"x-amz-checkout-csrf-token", sid},
		{"referer", refUrl},
	}
	data := [][]string{
		{"asin", item.Sku},
		{"sessionID", sid},
		{"offeringID", item.OfferId},
		{"buyNow", "1"},
		{"quantity", "1"},
		{"usePrimeHandler", "0"},
	}
	// data := [][]string{
	// 	{"offerListingID", item.OfferId},
	// 	{"ASIN", item.Sku},
	// 	{"merchantID", "ATVPDKIKX0DER"},
	// 	{"isMerchantExclusive", "0"},
	// 	{"session-id", sid},
	// 	{"rsid", sid},
	// 	{"quantity", "1"},
	// 	{"submit.buy-now", "Submit"},
	// 	{"usePrimeHandler", "0"},
	// }
	nreq := &nhttp.NhttpReq{
		Url:        reqUrl,
		Method:     "POST",
		Headers:    headers,
		Data:       data,
		DecodeBody: true,
	}
	resp, err := c.DoReq(*nreq)

	businessOrder := strings.Contains(resp.Body, "businessorder")
	pidFound := false

	if businessOrder {
		pidFound = testBusiness(c)

		if !pidFound {
			return structs.TestResult{Success: false, Message: "PID not found"}
		}

		sid, found := utils.Between(resp.Cookies, "session-id=", ";")
		if !found {
			return structs.TestResult{Success: false, Message: "Could not find session-id"}
		}

		return structs.TestResult{Success: true, Message: "Business session test passed successfully", Cookies: resp.Cookies, Sid: sid}
	}
	return checkSession("Buybox", resp, err)
}
func testTurboInit(c *nhttp.NhttpClient, item structs.NovaItem, sid string, addressId string) structs.TestResult {
	reqUrl := getTurboInitUrl(sid, item.Sku, item.OfferId)
	refUrl := amzn + `/gp/product/` + item.Sku + `/ref=` + getRandReferer()

	data := [][]string{
		{"isAsync", "1"},
		{"addressID", addressId},
		{"offerListing.1", item.OfferId},
		{"asin.1", item.Sku},
		{"quantity.1", "1"},
	}

	headers := [][]string{
		// {"sec-fetch-mode", "cors"},
		// {"sec-fetch-site", "same-origin"},
		// {"sec-fetch-dest", "empty"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"x-requested-with", "XMLHttpRequest"},
		{"referer", refUrl},
		{"x-amz-checkout-csrf-token", sid},
		{"x-amz-checkout-entry-referer-url", refUrl},
		{"x-amz-support-custom-signin", "1"},
		{"x-amz-turbo-checkout-dp-url", refUrl},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "POST",
		Headers:         headers,
		Data:            data,
		DecodeBody:      true,
		FollowRedirects: true,
	}

	resp, err := c.DoReq(*nreq)
	return checkSession("Turbo", resp, err)
}
func checkSession(method string, resp nhttp.NhttpResp, err error) structs.TestResult {
	if err != nil {
		return structs.TestResult{Success: false, Message: "Web error, status: " + strconv.Itoa(resp.Status)}
	}

	// addressId := utils.GetHtmlVal(resp.Body, "unifiedLocation1ClickAddress")
	expiredText := utils.GetHtmlVal(resp.Body, "cvf-account-switcher-sign-out-replace-text")
	pid := utils.GetHtmlVal(resp.Body, "purchaseID")
	pidFound := len(pid) == 19
	if !pidFound {
		_, pidFound = utils.Between(resp.Body, "checkout/spc?pid=", "&pipeline")
	}

	if expiredText != "" {
		return structs.TestResult{Success: false, Message: "Session expired."}
	} else if resp.Status == 204 || strings.Contains(resp.Body, "elect a payment") {
		return structs.TestResult{Success: false, Message: "Re-add payment method, set default address and 1-click setting"}
		// } else if addressId == "" || addressId == "add-new" {
		// 	return structs.TestResult{Success: false, Message: "Ensure default address is set and 1-click setting is enabled"}
	} else if resp.Status == 302 {
		log.Println("reqCheck Before Cap Location: ", resp.Location())
		err = ioutil.WriteFile("302onSessionCheck.txt", []byte(resp.Body), 0644)
		if err != nil {
			log.Println(err)
		}
		return structs.TestResult{Success: resp.Status == 200, Message: "Session test failed. Server returned url instead of checkout info: " + resp.Location() + " Account is most likely not configured properly, please make sure you can manually checkout and there's no pop-ups requesting address/ additional info."}

	} else if resp.Status != 200 {

		return structs.TestResult{Success: resp.Status == 200, Message: "Session test failed. Server returned status: " + strconv.Itoa(resp.Status) + " Account is most likely not configured properly, please make sure you can manually checkout and there's no pop-ups requesting address/ additional info."}
	} else if !pidFound {
		return structs.TestResult{Success: false, Message: "Session test method failed: " + method}
	}
	sid, found := utils.Between(resp.Cookies, "session-id=", ";")
	if !found {
		return structs.TestResult{Success: false, Message: "Could not find session-id"}
	}

	return structs.TestResult{Success: true, Message: "Session test passed successfully", Cookies: resp.Cookies, Sid: sid}

}
func testHome(c *nhttp.NhttpClient) bool {
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", "https://www.amazon.com/gp/css/homepage.html?ref_=nav_AccountFlyout_ya"},
	}
	nreq := nhttp.NhttpReq{
		Url:        "/",
		Method:     "GET",
		Headers:    headers,
		DecodeBody: true,
	}
	resp, err := c.DoReq(nreq)
	return resp.Status == 200 && err == nil
}
func testSessionReq(c *nhttp.NhttpClient) structs.TestResult {
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", "https://www.amazon.com/gp/css/homepage.html?ref_=nav_AccountFlyout_ya"},
	}
	nreq := nhttp.NhttpReq{
		Url:        "/cpe/yourpayments/wallet?ref_=ya_d_c_pmt_mpo",
		Method:     "GET",
		Headers:    headers,
		DecodeBody: true,
	}
	resp, err := c.DoReq(nreq)
	if err != nil {
		log.Println(err)
		return structs.TestResult{Success: false, Message: "Web error"}
	}
	addressId := utils.GetHtmlVal(resp.Body, "unifiedLocation1ClickAddress")
	expiredText := utils.GetHtmlVal(resp.Body, "cvf-account-switcher-sign-out-replace-text")
	//if strings.Contains(resp.GetHeader("Location"), "ap/signin"
	if addressId == "" || addressId == "add-new" { //initialCheck && (
		return structs.TestResult{Success: false, Message: "Payment method not set properly or 1-click setting not enabled"}
	} else if expiredText != "" || resp.Status == 302 {
		return structs.TestResult{Success: false, Message: "Session expired."}
	} else if resp.Status != 200 {
		return structs.TestResult{Success: resp.Status == 200, Message: "Session test failed. Server returned status: " + strconv.Itoa(resp.Status)}
	}

	return structs.TestResult{Success: true, Message: "Session test passed successfully", AddressId: addressId}
}
func testBusiness(c *nhttp.NhttpClient) bool {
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
	resp, err := c.DoReq(*nreq)
	found, err2 := regexp.MatchString(`purchaseId=[0-9]{3}-[0-9]{7}-[0-9]{7}`, resp.Body)
	return err2 == nil && found && err == nil
}
