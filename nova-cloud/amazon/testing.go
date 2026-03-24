package amazon

// import (
// 	"encoding/base64"
// 	"fmt"
// 	"nova-cloud/nhttp"
// 	"nova-cloud/structs"
// 	"nova-cloud/utils"
// 	"sync"
// 	"time"

// 	"github.com/google/uuid"
// )

// func (t *AmazonTask) crackedBurst() []structs.CheckoutResult {
// 	MAX_ROUNDS := 8
// 	BURST_COUNT := 3
// 	successCount := 0
// 	var cracked = []structs.CheckoutResult{}

// 	for c := 0; c < MAX_ROUNDS && successCount == 0 && !t.Success; c++ {

// 		wg := new(sync.WaitGroup)
// 		wg.Add(BURST_COUNT)

// 		for b := 0; b < BURST_COUNT && successCount == 0 && !t.Success; b++ {
// 			go func(i int) {
// 				defer wg.Done()
// 				tmp := t.cracked()
// 				if tmp.Success {
// 					cracked = append(cracked, tmp)
// 					successCount++
// 					t.Success = true
// 					t.update()
// 				}
// 			}(b)
// 		}
// 		waitTime := time.Now() // wait a bit to record attempts
// 		wg.Wait()
// 		if time.Since(waitTime) <= time.Millisecond*1500 { //time.Millisecond*ATTEMPT_DELAY
// 			utils.Delay(ATTEMPT_DELAY) // we want to wait a little bit in between each burst attempt
// 		}
// 	}
// 	t.tlog("Checkout[ co-cracked ]", "- Success:", successCount)
// 	return cracked
// }

// //todo: look at this req
// func (task *AmazonTask) alloybiggay() structs.CheckoutResult {
// 	method := "co-alloygay"
// 	reqUrl := "/acp/buy-again-grid-desktop/1nnktaznjiphohvc/addToCart"

// 	headers := &[][]string{
// 		{"accept", "text/html, application/json"},
// 		{"content-type", "application/json"},
// 		{"sec-fetch-mode", "no-cors"},
// 		{"sec-fetch-site", "same-origin"},
// 		{"sec-fetch-user", "?1"},
// 		{"sec-fetch-dest", "empty"},
// 		{"referer", "https://www.amazon.com/gp/buyagain?_encoding=UTF8&orderFilter=buyagain"},
// 		{"upgrade-insecure-requests", "1"},
// 		// {"cookie", task.Account.CookieString},
// 		{"x-requested-with", "XMLHttpRequest"},
// 		{"x-amz-acp-params", "tok=p4vM9QpfJUqSvs9ZZYEBgwfmhJ4ZTSHo5nPzcZxE318;ts=1644289451305;rid=N6WMRE7FS501QZD0HQ01;d1=701;d2=MG;tpm=CGHBD;ref=rp"},
// 	}

// 	json := `{"addToCartFormKeyValues":{"session-id":"` + task.Account.Sid + `","CSRF":"` + "gz6sYrZt3WFCWXsZ56RHdDqnMoVPuB/VGXC4tVmDmfZoAAAADAAAAABiAd2rcmF3AAAAABVX8CwXqz4nuL9RKX///w==" + `","asin.1":"` + task.Sku + `","discoveredAsins.1":"` + task.Sku + `","item.1.asin":"` + task.Sku + `","offeringID.1":"` + task.Sku + `","quantity.1":"1","submit.addToCart":""},"numItems":1}`

// 	nreq := &nhttp.NhttpReq{
// 		Url:     reqUrl,
// 		Method:  "POST",
// 		Headers: *headers,
// 		// Data:       data,
// 		JSON:       json,
// 		DecodeBody: false,
// 	}
// 	resp, err := task.Client.DoReq(*nreq)
// 	fakeCart := structs.CartResult{
// 		Success: true,
// 		Sku:     task.Sku,
// 		Item:    task.Item,
// 		Price:   "0",
// 	}
// 	return task.getCheckoutResult(resp, method, fakeCart, err)
// }
// func (task *AmazonTask) eggsssddeede() structs.CartResult {
// 	method := "eggsssddeede"
// 	reqUrl := "/gp/aw/c/ref=mw_dp_buy_crt" //"/gp/checkoutportal/enter-checkout.html/ref=dp_mw_buy_now"
// 	refUrl := amzn + `/gp/product/` + task.Sku + `/ref=` + getRandReferer()

// 	headers := &[][]string{
// 		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
// 		{"content-type", "application/x-www-form-urlencoded"},
// 		{"sec-fetch-mode", "cors"},
// 		{"sec-fetch-site", "same-origin"},
// 		{"sec-fetch-dest", "empty"},
// 		{"referer", refUrl},
// 	}

// 	data := [][]string{
// 		{"verificationSessionID", task.Account.Sid},
// 		{"a", task.Sku},
// 		{"ctaPageType", "oneclick"},
// 		{"quantity", "1"},
// 		{"snsOnmlOfferId", ""},
// 		{"oid", task.OfferId},
// 		{"customId", ""},
// 		{"canAddToCart", "true"},
// 		{"signInToHUC", "1"},
// 		{"snsMerchantID", ""},
// 		// {"o", "add"},

// 		{"items[0.base][asin]", task.Sku},
// 		{"ctaDeviceType", "mobile"},
// 		{"snsOfferListingID", ""},
// 		{"snsAddressId", ""},
// 		{"items[0.base][offerListingId]", task.OfferId},
// 		{"coliid", ""},
// 		{"colid", ""},
// 		{"rcxOrdFreq", ""},
// 		{"offerListingId", task.OfferId},
// 		{"snsOptIn", ""},
// 		{"snsMostCommonFrequency", ""},
// 		{"rebateId", ""},
// 		// {"submit.add-to-cart", "Submit Query"},
// 		//
// 		{"asin", task.Sku},
// 		{"buyNow", "1"},
// 		{"skipCart", "1"},
// 		{"submit.one-click-order.x", "Buy now with 1-Click"},
// 		{"dropdown-selection", task.Account.AddressID},
// 		{"dropdown-selection-ubb", task.Account.AddressID},
// 		{"lineitemids0", uuid.New().String()},
// 	}
// 	// data := [][]string{
// 	// 	{"asin", task.Sku},
// 	// 	{"sessionID", task.Account.Sid},
// 	// 	{"offeringID", task.OfferId},
// 	// 	{"buyNow", "1"},
// 	// 	{"quantity", "1"},
// 	// 	{"usePrimeHandler", "0"},
// 	// 	// {"submit.one-click-order.x", "Submit"},

// 	// 	{"isAddon", "0"},
// 	// 	{"skipCart", "1"},
// 	// 	{"session-id", task.Account.Sid},
// 	// 	{"rsid", task.Account.Sid},
// 	// 	// {"submit.one-click-order.x", "Buy now with 1-Click"},
// 	// 	{"submit.one-click-order.x", "Buy now with 1-Click  <sup>&reg</sup>"},
// 	// 	{"dropdown-selection", task.Account.AddressID},
// 	// 	{"dropdown-selection-ubb", task.Account.AddressID},
// 	// 	{"placeYourOrder1", "1"},
// 	// 	{"forcePlaceOrder", "Place this duplicate order"},
// 	// 	{"cache-buster", fmt.Sprint(time.Now().UnixMilli() - int64(utils.RandInt(1, 5)))},
// 	// 	{"lineitemids0", uuid.New().String()},
// 	// }

// 	nreq := &nhttp.NhttpReq{
// 		Url:        reqUrl,
// 		Method:     "POST",
// 		Headers:    *headers,
// 		Data:       data,
// 		DecodeBody: true,
// 		Mobile:     true,
// 	}
// 	resp, err := task.Client.DoReq(*nreq)
// 	return task.getAtcResult(resp, method, err)
// }
// func (task *AmazonTask) lmfao() structs.CartResult {
// 	method := "cart-asdasd"
// 	reqUrl := "/gp/aw/c/ref=mw_dp_buy_crt" //"/gp/checkoutportal/enter-checkout.html/ref=dp_mw_buy_now"
// 	refUrl := amzn + `/gp/product/` + task.Sku + `/ref=` + getRandReferer()

// 	headers := &[][]string{
// 		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
// 		{"content-type", "application/x-www-form-urlencoded"},
// 		{"sec-fetch-mode", "cors"},
// 		{"sec-fetch-site", "same-origin"},
// 		{"sec-fetch-dest", "empty"},
// 		{"referer", refUrl},
// 	}

// 	// data := [][]string{
// 	// 	{"CSRF", ""},
// 	// 	{"offerListingID", task.OfferId},
// 	// 	{"ASIN", task.Sku},
// 	// 	{"session-id", task.Account.Sid},
// 	// 	{"isMerchantExclusive", "0"},
// 	// 	{"merchantID", "ATVPDKIKX0DER"},
// 	// 	{"isAddon", "0"},
// 	// 	{"sellingCustomerID", ""},
// 	// 	{"qid", ""},
// 	// 	{"sr", ""},
// 	// 	{"storeID", ""},
// 	// 	{"tagActionCode", ""},
// 	// 	{"viewID", "glance"},
// 	// 	{"rebateId", ""},
// 	// 	{"ctaDeviceType", "desktop"},
// 	// 	{"ctaPageType", "detail"},
// 	// 	{"rsid", task.Account.Sid},
// 	// 	{"sourceCustomerOrgListID", ""},
// 	// 	{"sourceCustomerOrgListItemID", ""},
// 	// 	{"wlPopCommand", "0"},
// 	// 	{"quantity", "1"},
// 	// 	{"submit.buy-now", "Submit"},
// 	// 	{"dropdown-selection", ""},
// 	// 	{"dropdown-selection-ubb", ""},
// 	// 	{"usePrimeHandler", "0"},
// 	// }

// 	*headers = append(*headers, [][]string{{"referrer-policy", "strict-origin-when-cross-origin"}}...)
// 	data := [][]string{
// 		{"asin", task.Sku},
// 		{"sessionID", task.Account.Sid},
// 		{"offeringID", task.OfferId},
// 		{"buyNow", "1"},
// 		{"quantity", "1"},
// 		{"usePrimeHandler", "0"},
// 		// {"submit.one-click-order.x", "Submit"},

// 		{"isAddon", "0"},
// 		{"skipCart", "1"},
// 		{"session-id", task.Account.Sid},
// 		{"rsid", task.Account.Sid},
// 		// {"submit.one-click-order.x", "Buy now with 1-Click"},
// 		{"submit.one-click-order.x", "Buy now with 1-Click  <sup>&reg</sup>"},
// 		{"dropdown-selection", task.Account.AddressID},
// 		{"dropdown-selection-ubb", task.Account.AddressID},
// 		{"placeYourOrder1", "1"},
// 		{"forcePlaceOrder", "Place this duplicate order"},
// 		{"cache-buster", fmt.Sprint(time.Now().UnixMilli() - int64(utils.RandInt(1, 5)))},
// 		{"lineitemids0", uuid.New().String()},
// 	}

// 	nreq := &nhttp.NhttpReq{
// 		Url:             reqUrl,
// 		Method:          "POST",
// 		Headers:         *headers,
// 		Data:            data,
// 		DecodeBody:      true,
// 		FollowRedirects: true,
// 	}
// 	resp, err := task.Client.DoReq(*nreq)
// 	return task.getAtcResult(resp, method, err)
// }
// func (task *AmazonTask) sauceNEW2222() structs.CheckoutResult {
// 	method := "co-asdasdasd"
// 	// task.Sku = "B08JD5VWJT"
// 	reqUrl := "/gp/add-to-cart/json"
// 	headers := &[][]string{
// 		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"},
// 		{"content-type", "application/x-www-form-urlencoded"},
// 		{"sec-fetch-mode", "navigate"},
// 		{"sec-fetch-site", "same-origin"},
// 		{"sec-fetch-user", "?1"},
// 		{"sec-fetch-dest", "document"},
// 		{"referer", amzn + `/gp/product/` + task.Sku + `/ref=` + getRandReferer()},
// 		{"upgrade-insecure-requests", "1"},
// 	}
// 	data := [][]string{
// 		{"session-id", task.Account.Sid},
// 		{"clientName", "retailwebsite"}, //task.Account.BuyboxCsrf},
// 		{"nextPage", "cartitems"},
// 		{"ASIN", task.Sku},
// 		{"offerListingID", task.OfferId},
// 		{"quantity", "1"},
// 		{"offerListingID.1", task.OfferId},
// 		{"rsid", task.Account.Sid},
// 		{"submit.one-click-order.x", "Submit"},
// 	}

// 	nreq := &nhttp.NhttpReq{
// 		Url:             reqUrl,
// 		Method:          "POST",
// 		Headers:         *headers,
// 		Data:            data,
// 		DecodeBody:      false,
// 		FollowRedirects: false,
// 	}
// 	resp, err := task.Client.DoReq(*nreq)
// 	fakeCart := structs.CartResult{
// 		Success: true,
// 		Sku:     task.Sku,
// 		Item:    task.Item,
// 		Price:   "0",
// 	}
// 	return task.getCheckoutResult(resp, method, fakeCart, err)
// }

// //https://www.amazon.com/gp/huc/csrf-add.html/ref=sw_atc_a_1?ie=UTF8&pd_rd_i=B0117U0G3M&pd_rd_w=x1Ta7&pf_rd_p=c5782c2a-a8b1-4df0-b374-0ebeeb23f402&pf_rd_r=PTEVZTG5D1MBBWZQA09A&pd_rd_r=077d9829-14db-4ac1-9f42-2769e5c2e080&pd_rd_wg=UxUOX
// func (task *AmazonTask) sauceurmom() structs.CheckoutResult {
// 	method := "co-urm0m"
// 	// task.Sku = "B08JD5VWJT"
// 	reqUrl := "/gp/huc/csrf-add.html/ref=sw_atc_a_1?ie=UTF8&pd_rd_i=" + task.Sku + "&pd_rd_w=x1Ta7&pf_rd_p=c5782c2a-a8b1-4df0-b374-0ebeeb23f402&pf_rd_r=2YHVZB7Z1FX1847JEVYV&pd_rd_r=077d9829-14db-4ac1-9f42-2769e5c2e080&pd_rd_wg=UxUOX"

// 	reqUrl = "/gp/huc/csrf-add.html/ref=sw_atc_a_0?ie=UTF8&pd_rd_i=B078W3QSZY&pd_rd_w=zEGWI&pf_rd_p=cd4fe9ec-c894-47ba-8392-94f8356306e9&pf_rd_r=5D11P88SS0HZ0RPJQ1D0&pd_rd_r=b3bed46d-9c91-465f-8d73-17b66e7908c2&pd_rd_wg=l71lB"

// 	// reqUrl = "/gp/product/handle-buy-box/actions/" + task.getActionIdentifier("3.97") + "?submit.one-click-order.x=Buy+now+with+1-Click"
// 	headers := &[][]string{
// 		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"},
// 		{"content-type", "application/x-www-form-urlencoded"},
// 		{"sec-fetch-mode", "navigate"},
// 		{"sec-fetch-site", "same-origin"},
// 		{"sec-fetch-user", "?1"},
// 		{"sec-fetch-dest", "document"},
// 		{"referer", "https://www.amazon.com/cart/smart-wagon?newItems=C3f57bc93-be72-41f7-ae8f-8d06c5d00372,1&cartObjectKey=ZR62W12MFA6S80KB6X15"},
// 		{"upgrade-insecure-requests", "1"},
// 	}
// 	data := [][]string{
// 		{"asin." + task.Sku, task.Sku},
// 		{"asin", task.Sku},
// 		{"discoveredAsins.1", task.Sku},
// 		{"item." + task.Sku + ".asin", task.Sku},
// 		{"offeringID." + task.Sku, task.OfferId},
// 		{"session-id", task.Account.Sid},
// 		{"CSRF", "g3kf00nYBq2qQ06oGtYh50rywKwzn0SlH4gBjmKGYR4ZAAAADAAAAABiAc6scmF3AAAAABVX8CwXqz4nuL9RKX///w=="}, //task.Account.BuyboxCsrf},
// 		{"isSmartWagonCard", "1"},
// 		{"previousRID", "5D11P88SS0HZ0RPJQ1D0"},
// 		{"clickType", "AddToCart"}, // todo:oneclick?
// 		{"widgetName", "undefined"},
// 		{"quantity." + task.Sku, "1"},
// 		{"submit.addToCart", "Submit Query"},
// 		// {"submit.one-click-order.x", "Submit"}, //todo
// 	}

// 	nreq := &nhttp.NhttpReq{
// 		Url:        reqUrl,
// 		Method:     "POST",
// 		Headers:    *headers,
// 		Data:       data,
// 		DecodeBody: false,
// 	}
// 	resp, err := task.Client.DoReq(*nreq)
// 	fakeCart := structs.CartResult{
// 		Success: true,
// 		Sku:     task.Sku,
// 		Item:    task.Item,
// 		Price:   "0",
// 	}
// 	return task.getCheckoutResult(resp, method, fakeCart, err)
// }
// func (task *AmazonTask) sauceNEW() structs.CheckoutResult {
// 	method := "co-sauceyyy"
// 	// task.Sku = "B08JD5VWJT"
// 	reqUrl := "/api/bifrost/acquisitions/v1/actions/" + task.getActionIdentifier("3.97") + "?ref_=dbs_t_buy_rwt_nmg_nis_1c00"
// 	reqUrl = "/gp/product/handle-buy-box/actions/" + task.getActionIdentifier("3.97") + "?submit.one-click-order.x=Buy+now+with+1-Click"
// 	headers := &[][]string{
// 		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"},
// 		{"content-type", "application/x-www-form-urlencoded"},
// 		{"sec-fetch-mode", "navigate"},
// 		{"sec-fetch-site", "same-origin"},
// 		{"sec-fetch-user", "?1"},
// 		{"sec-fetch-dest", "document"},
// 		{"referer", amzn + `/gp/product/` + task.Sku + `/ref=` + getRandReferer()},
// 		{"upgrade-insecure-requests", "1"},
// 	}
// 	data := [][]string{
// 		{"csrf", "g05a+n+TjIAe9C67qaR8FaFjVaZ3yNOWZw7fjk7b5Lw2AAAAAQAAAABiADaycmF3AAAAAKs+FBXVfD4nuL9rqj+gAw=="}, //task.Account.BuyboxCsrf},
// 		{"x-client-id", "typ-nis"},
// 		//
// 		{"ASIN", task.Sku},
// 		{"offerListingID", task.OfferId},
// 		{"quantity", "1"},
// 		// {"offerListingID.1", task.OfferId},
// 		// {"session-id", task.Account.Sid},
// 		// {"rsid", task.Account.Sid},
// 		// {"submit.one-click-order.x", "Submit"},
// 	}

// 	nreq := &nhttp.NhttpReq{
// 		Url:        reqUrl,
// 		Method:     "POST",
// 		Headers:    *headers,
// 		Data:       data,
// 		DecodeBody: false,
// 	}
// 	resp, err := task.Client.DoReq(*nreq)
// 	fakeCart := structs.CartResult{
// 		Success: true,
// 		Sku:     task.Sku,
// 		Item:    task.Item,
// 		Price:   "0",
// 	}
// 	return task.getCheckoutResult(resp, method, fakeCart, err)
// }
// func (task *AmazonTask) sauceNEW2() structs.CheckoutResult {
// 	method := "co-sauceyyy"
// 	reqUrl := "/api/bifrost/acquisitions/batch/v1/asins?x-client-id=ebook-dp-next-x&ref_=dbs_p_pwh_rwt_anx_bybut_1"

// 	headers := &[][]string{
// 		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"},
// 		{"content-type", "application/x-www-form-urlencoded"},
// 		{"sec-fetch-mode", "navigate"},
// 		{"sec-fetch-site", "same-origin"},
// 		{"sec-fetch-user", "?1"},
// 		{"sec-fetch-dest", "document"},
// 		{"referer", amzn + `/gp/product/` + task.Sku + `/ref=` + getRandReferer()},
// 		{"upgrade-insecure-requests", "1"},
// 	}
// 	data := [][]string{
// 		{"csrf", "gwUG6RqcsAQZ5mE8+19GWQXZ2BgA7HcQG2qNE06npccyAAAAAQAAAABiAD5WcmF3AAAAAKs+FBXVfD4nuL9rqj+gAw=="}, //task.Account.BuyboxCsrf},
// 		{"items[0].action.asin", "B07SNQNGQH"},
// 		{"items[0].action.actionType", "Buy"},
// 		{"items[0].action.displayedPrice.currency", "USD"},
// 		{"items[0].action.displayedPrice.value", "0.00"},

// 		{"metadata.batchInfo.parentAsin", "B07SNQNGQH"}, // should be a "parent" asin?
// 		{"metadata.batchInfo.priceType", "standard"},

// 		{"metadata.references[0].key", "CollectionsBulkAcquisition.parentAsin"},
// 		{"metadata.references[0].value", "B07SNQNGQH"},

// 		{"metadata.references[1].key", "CollectionsBulkAcquisition.priceType"},
// 		{"metadata.references[1].value", "standard"},

// 		{"metadata.references[2].key", "CollectionsBulkAcquisition.numItems"},
// 		{"metadata.references[2].value", "2 items"},
// 	}

// 	nreq := &nhttp.NhttpReq{
// 		Url:        reqUrl,
// 		Method:     "POST",
// 		Headers:    *headers,
// 		Data:       data,
// 		DecodeBody: false,
// 	}
// 	resp, err := task.Client.DoReq(*nreq)
// 	fakeCart := structs.CartResult{
// 		Success: true,
// 		Sku:     task.Sku,
// 		Item:    task.Item,
// 		Price:   "0",
// 	}
// 	return task.getCheckoutResult(resp, method, fakeCart, err)
// }
// func (t *AmazonTask) cracked() structs.CheckoutResult {
// 	method := "co-cracked"
// 	reqUrl := "/gp/product/handle-buy-box" //"/gp/product/handle-buy-box" ///ref=dp_start-bbf_1_glance

// 	headers := [][]string{
// 		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
// 		{"content-type", "application/x-www-form-urlencoded"},
// 		{"sec-fetch-mode", "navigate"},
// 		{"sec-fetch-site", "none"},
// 		{"sec-fetch-user", "?1"},
// 		{"sec-fetch-dest", "document"},
// 		{"referer", amzn + `/gp/product/` + t.Sku + `/ref=` + getRandReferer()},
// 		{"upgrade-insecure-requests", "1"},
// 	}

// 	data := [][]string{
// 		{"skipCart", "1"},
// 		{"offerListingID", t.OfferId},
// 		{"session-id", t.Account.Sid},
// 		{"rsid", t.Account.Sid},
// 		{"submit.one-click-order.x", "Buy now with 1-Click"},
// 		{"dropdown-selection", t.Account.AddressID},
// 		{"dropdown-selection-ubb", t.Account.AddressID},
// 		{"forcePlaceOrder", "Place this duplicate order"},
// 		{"cache-buster", fmt.Sprint(time.Now().UnixMilli() - int64(utils.RandInt(1, 5)))},
// 		{"lineitemids0", uuid.New().String()},
// 		// {"placeYourOrder", "1"},
// 		// {"order0", "next-1dc"},
// 		// {"currentshippingspeed", "next-1dc"},
// 		// {"previousShippingSpeed0", "next-1dc"},
// 		// {"concealment-item-message", "Ship in Amazon packaging selected"},
// 	}

// 	nreq := nhttp.NhttpReq{
// 		Url:        reqUrl,
// 		Method:     "POST",
// 		Headers:    headers,
// 		Data:       data,
// 		DecodeBody: false,
// 	}
// 	resp, err := t.Client.DoReq(nreq)
// 	fakeCart := structs.CartResult{
// 		Success: true,
// 		Sku:     t.Sku,
// 		Item:    t.Item,
// 		Price:   "0",
// 	}
// 	return t.getCheckoutResult(resp, method, fakeCart, err)
// }
// func (task *AmazonTask) getActionIdentifier(price string) string {
// 	//B07SNQNGQH:ATVPDKIKX0DER:Buy:null:0.00:USD:null
// 	str := task.Sku + `:ATVPDKIKX0DER:Buy:null:` + price + `:USD:null`
// 	return "arn:action:pa:1:" + base64.StdEncoding.EncodeToString([]byte(str))
// }
