package ace

import (
	"encoding/json"
	"fmt"
	"log"
	"math"
	aycd "nova-task-engine/autosolve"
	"nova-task-engine/nhttp"
	"nova-task-engine/utils"
	"strings"

	"github.com/recoilme/pudge"
)

func (t *AceTask) FastAtc(item ScottyItem) ScottyRequestResult {
	log.Println(t.Id, "Fast ATCing ", item.ProductId)
	reqUrl := "https://www.scottycameron.com/store/scottyproduct/addtocartproduct"

	data := [][]string{
		{"ProductId", item.ProductId},
		{"SKU", item.Sku},
		{"ProductType", "SimpleProduct"},
		{"Quantity", "1"},
		{"ParentProductId", item.ProductId},
		{"ConfigurableProductSKUs", ""},
		{"AddOnProductSKUs", ""},
		{"PersonalisedCodes", ""},
		{"PersonalisedValues", ""},
		{"IsRedirectToCart", "False"},
		{"__RequestVerificationToken", t.ReqToken},
		{"X-Requested-With", "XMLHttpRequest"},
	}

	headers := [][]string{
		{"accept", "*/*"},
		{"x-requested-with", "XMLHttpRequest"},
		{"accept-language", "en-US,en;q=0.9"},
		{"device-memory", "8"},
		{"sec-ch-device-memory", "8"},
		{"sec-ch-dpr", "1"},
		{"sec-ch-ua", t.Secchua},
		{"x-newrelic-id", "VQABWFZUCBAEXFRRAQkCVVc="},
		{"content-type", "application/x-www-form-urlencoded; charset=UTF-8"},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "none"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"viewport-width", "1920"},
		{"accept-encoding", "gzip, deflate, br"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", "https://www.scottycameron.com/store/gallery-putters/"},
	}

	nreq := &nhttp.NhttpReq{
		Url:        reqUrl,
		Method:     "POST",
		Data:       data,
		Headers:    headers,
		DecodeBody: true,
		AdvancedUA: false,
	}
	resp, err := t.Client.DoReq(*nreq)
	if err != nil {
		return ScottyRequestResult{
			Success: false,
			Error:   err,
		}
	}
	if strings.Contains(resp.Body, "Product is added to the cart") || strings.Contains(resp.Body, "max quantity") {
		return ScottyRequestResult{
			Success: true,
			Error:   nil,
		}
	}
	scottyResponse := ScottyResponseJSON{}
	log.Println(t.Id, "ATC Fast Response: ", resp.Body)
	if err := json.Unmarshal([]byte(resp.Body), &scottyResponse); err != nil {
		log.Println(err)
		return ScottyRequestResult{
			Success: false,
			Error:   err,
		}
	}

	if scottyResponse.ErrorCode != 123 {
		log.Println(t.Id, "ATC Fast Failed With Code: ", scottyResponse.ErrorCode)
		return ScottyRequestResult{
			Success: false,
			Error:   nil,
		}
	} else {
		return ScottyRequestResult{
			Success: true,
			Error:   nil,
		}
	}

}

func (t *AceTask) NormalAtc(pid string) bool {
	log.Println(t.Id, "Normal ATCing ", pid)
	dateNow := utils.DateNow()
	reqUrl := `https://www.scottycameron.com/store/scottyproduct/addtocartplp/?productId=` + pid + `&X-Requested-With=XMLHttpRequest&_=` + dateNow

	headers := [][]string{
		{"accept", "*/*"},
		{"accept-language", "en-US,en;q=0.9"},
		{"sec-ch-ua", t.Secchua},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-ch-ua-platform", "\"Windows\""},
		{"sec-fetch-dest", "empty"},
		{"sec-fetch-mode", "cors"},
		{"sec-fetch-site", "same-origin"},
		{"service-worker-navigation-preload", "true"},
		{"x-newrelic-id", "VQABWFZUCBAEXFRRAQkCVVc="},
		{"x-requested-with", "XMLHttpRequest"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", "https://www.scottycameron.com/store/gallery-putters/"},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "GET",
		Headers:         headers,
		DecodeBody:      true,
		AdvancedUA:      false,
		FollowRedirects: true,
	}
	resp, err := t.Client2.DoReq(*nreq)
	if err != nil {
		return false
	}
	if strings.Contains(resp.Body, "Product is added to the cart") || strings.Contains(resp.Body, "max quantity") {
		return true
	} else {
		return false
	}

}

func (t *AceTask) GetCart() ScottyRequestResult {
	reqUrl := `https://www.scottycameron.com/store/cart/`

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"accept-language", "en-US,en;q=0.9"},
		{"sec-ch-ua", t.Secchua},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-ch-ua-platform", "\"Windows\""},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-user", "?1"},
		{"service-worker-navigation-preload", "true"},
		{"x-newrelic-id", "VQABWFZUCBAEXFRRAQkCVVc="},
		{"x-requested-with", "XMLHttpRequest"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", "https://www.scottycameron.com/store/cart/"},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "GET",
		Headers:         headers,
		DecodeBody:      true,
		AdvancedUA:      false,
		FollowRedirects: true,
	}
	resp, err := t.Client.DoReq(*nreq)
	if err != nil {
		return ScottyRequestResult{
			Success: false,
			Error:   err,
		}
	}
	ReqToken := utils.GetHtmlVal(resp.Body, `__RequestVerificationToken`)
	if ReqToken != "" {
		return ScottyRequestResult{
			Success: true,
			Error:   nil,
			Token:   ReqToken,
		}
	} else {
		return ScottyRequestResult{
			Success: false,
			Error:   nil,
		}
	}

}

func (t *AceTask) RemoveFullCart(token string) ScottyRequestResult {
	reqUrl := "https://www.scottycameron.com/store/cart/removeallcartitem"

	data := [][]string{
		{"__RequestVerificationToken", token},
		{"X-Requested-With", "XMLHttpRequest"},
	}

	headers := [][]string{
		{"accept", "*/*"},
		{"x-requested-with", "XMLHttpRequest"},
		{"accept-language", "en-US,en;q=0.9"},
		{"device-memory", "8"},
		{"sec-ch-device-memory", "8"},
		{"sec-ch-dpr", "1"},
		{"sec-ch-ua", t.Secchua},
		{"x-newrelic-id", "VQABWFZUCBAEXFRRAQkCVVc="},
		{"content-type", "application/x-www-form-urlencoded; charset=UTF-8"},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-ch-ua-platform", "\"Windows\""},
		{"sec-fetch-dest", "empty"},
		{"sec-fetch-mode", "cors"},
		{"sec-fetch-site", "same-origin"},
		{"upgrade-insecure-requests", "1"},
		{"viewport-width", "1920"},
		{"accept-encoding", "gzip, deflate, br"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", "https://www.scottycameron.com/store/cart/"},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "POST",
		Data:            data,
		Headers:         headers,
		DecodeBody:      true,
		AdvancedUA:      false,
		FollowRedirects: false,
	}
	resp, err := t.Client.DoReq(*nreq)
	if err != nil {
		return ScottyRequestResult{
			Success: false,
			Error:   err,
		}
	}

	log.Println(t.Id, "Clear Full Cart Response: ", resp.Body)

	if resp.Status == 302 && resp.Location() == "/store/Cart" {
		log.Println(t.Id, "Clear Full Cart Success")
		return ScottyRequestResult{
			Success: true,
			Error:   nil,
		}
	} else {
		log.Println(t.Id, "Clear Full Cart Failed: ", resp.Status, resp.Location())
		return ScottyRequestResult{
			Success: false,
			Error:   nil,
		}
	}

}

func (t *AceTask) GetLoginPage() ScottyRequestResult {
	reqUrl := `https://www.scottycameron.com/store/user/login/`

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"accept-language", "en-US,en;q=0.9"},
		{"sec-ch-ua", t.Secchua},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-ch-ua-platform", "\"Windows\""},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-user", "?1"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"service-worker-navigation-preload", "true"},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "GET",
		Headers:         headers,
		DecodeBody:      true,
		AdvancedUA:      false,
		FollowRedirects: true,
	}
	resp, err := t.Client.DoReq(*nreq)
	if err != nil {
		return ScottyRequestResult{
			Success: false,
			Error:   err,
		}
	}
	ReqToken := utils.GetHtmlVal(resp.Body, `__RequestVerificationToken`)
	if ReqToken != "" {
		return ScottyRequestResult{
			Success: true,
			Error:   nil,
			Token:   ReqToken,
		}
	} else {
		return ScottyRequestResult{
			Success: false,
			Error:   nil,
		}
	}

}

func (t *AceTask) PostLogin(token string) ScottyRequestResult {
	reqUrl := "https://www.scottycameron.com/store/user/login/"
	log.Println(t.Id, "Login Password: ", t.Billing_Profile.Password)

	data := [][]string{
		{"__RequestVerificationToken", token},
		{"Username", t.Billing_Profile.Email},
		{"Password", t.Billing_Profile.Password},
		{"g-recaptcha-response", t.LoginToken},
		{"h-captcha-response", t.LoginToken},
		{"RememberMe", "true"},
	}

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"x-requested-with", "XMLHttpRequest"},
		{"accept-language", "en-US,en;q=0.9"},
		{"cache-control", "max-age=0"},
		{"device-memory", "8"},
		{"sec-ch-device-memory", "8"},
		{"sec-ch-dpr", "1"},
		{"sec-ch-ua", t.Secchua},
		{"content-type", "application/x-www-form-urlencoded"},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-ch-ua-platform", "\"Windows\""},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-mode", "cors"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"viewport-width", "1920"},
		{"accept-encoding", "gzip, deflate, br"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", "https://www.scottycameron.com/store/user/login/"},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "POST",
		Data:            data,
		Headers:         headers,
		DecodeBody:      true,
		AdvancedUA:      false,
		FollowRedirects: false,
	}
	resp, err := t.Client.DoReq(*nreq)
	if err != nil {
		return ScottyRequestResult{
			Success: false,
			Error:   err,
		}
	}

	log.Println(t.Id, "Login Response: ", resp.Body)
	log.Println(t.Id, "Login Location: ", resp.Location())

	if resp.Location() == "/store/" {
		log.Println(t.Id, "Login Success")
		return ScottyRequestResult{
			Success: true,
			Error:   nil,
		}
	} else {
		log.Println(t.Id, "Login Failed: ", resp.Status, resp.Location())
		return ScottyRequestResult{
			Success: false,
			Error:   nil,
		}
	}

}

func (t *AceTask) ReqPutterPage(init bool) ScottyMonitorResult {
	defer func() {
		if r := recover(); r != nil {
			log.Println(t.Id, "Recovered Scotty Monitors Error:", r)
		}
	}()
	liveProducts := []ScottyItem{}
	url := "https://www.scottycameron.com/store/gallery-putters/"
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"accept-language", "en-US,en;q=0.9"},
		{"device-memory", "8"},
		{"cache-control:", "max-age=0, must-revalidate"},
		{"sec-ch-device-memory", "8"},
		{"sec-ch-dpr", "1"},
		{"sec-ch-ua", t.Secchua},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "none"},
		{"sec-fetch-user", "?1"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", `https://www.scottycameron.com/`},
	}
	nreq := &nhttp.NhttpReq{
		Url:             url,
		Method:          "GET",
		Headers:         headers,
		FollowRedirects: true,
	}
	resp, err := t.Client3.DoReq(*nreq)
	if err != nil {
		log.Println(t.Id, "Error:", err)
		return ScottyMonitorResult{Success: false}
	}
	//log.Println(resp.Body)
	if strings.Contains(resp.Body, "hdgProductName") {
		log.Println(t.Id, "Got Product Page", resp.Status)

		productArr := strings.Split(resp.Body, "hdgProductName")

		for _, product := range productArr {
			if strings.Contains(product, "publishproductid") {
				name, nameFound := utils.Between(product, "<a title=", `" href`)
				log.Println(t.Id, "Found Name", name)
				productId, productIdFound := utils.Between(product, `publishproductid="`, `"`)
				log.Println(t.Id, "Found ProductID", productId)

				sku, skuFound := utils.Between(product, `data-sku="`, `"`)
				log.Println(t.Id, "Found Sku", sku)

				price, priceFound := utils.Between(product, `"SimpleProduct">`, `</span>`)
				finalPrice := utils.ParseNum(price)
				log.Println(t.Id, "Found Price", finalPrice)

				if nameFound && productIdFound && skuFound && priceFound {

					if init || utils.CheckClub(name, float64(finalPrice)) {
						liveProducts = append(liveProducts, ScottyItem{
							Name:      name,
							ProductId: productId,
							Sku:       sku,
							Price:     finalPrice,
						})
					}
				} else {
					log.Println(t.Id, "Error:", "Could not find all fields in product")
				}
			}
		}

	} else if strings.Contains(resp.Body, "sold out at this time") {
		{
			liveProducts = append(liveProducts, ScottyItem{
				Name:      "Putter",
				ProductId: "9358",
				Sku:       "102883",
				Price:     395,
			})
		}
	} else {
		log.Println(t.Id, "Failed Product Page", resp.Status, resp.Body)
		return ScottyMonitorResult{Success: false}
	}
	// log.Println(resp.Body)
	if len(liveProducts) > 0 {
		log.Println(t.Id, "Found", len(liveProducts), "products")
		return ScottyMonitorResult{Success: true, Items: liveProducts}
	} else {
		log.Println(t.Id, "Found No New Products")
		return ScottyMonitorResult{Success: false}
	}

}
func (t *AceTask) GetShippingAndTax() ScottyRequestResult {
	// fetch("https://www.scottycameron.com/store/checkout/cartreview?shippingOptionId=6&shippingAddressId=547179&shippingCode=2%20Day&additionalInstruction=undefined&isCalculateCart=true", {
	// 	"headers": {
	// 	  "accept": "*/*",
	// 	  "accept-language": "en-US,en;q=0.9",
	// 	  "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
	// 	  "sec-ch-ua": "\"Chromium\";v=\"106\", \"Google Chrome\";v=\"106\", \"Not;A=Brand\";v=\"99\"",
	// 	  "sec-ch-ua-mobile": "?0",
	// 	  "sec-ch-ua-platform": "\"Windows\"",
	// 	  "sec-fetch-dest": "empty",
	// 	  "sec-fetch-mode": "cors",
	// 	  "sec-fetch-site": "same-origin",
	// 	  "x-newrelic-id": "VQABWFZUCBAEXFRRAQkCVVc=",
	// 	  "x-requested-with": "XMLHttpRequest",
	// 	  "cookie": "CookieConsent={stamp:%27-1%27%2Cnecessary:true%2Cpreferences:true%2Cstatistics:true%2Cmarketing:true%2Cver:1%2Cutc:1663769772450%2Cregion:%27US%27}; ASP.NET_SessionId=msxlsaa2vjaibvfagzku5pfw; _WebStorePublishState=PRODUCTION; _WebStoreculture=1; culture=en; __RequestVerificationToken_L3N0b3Jl0=6Ci1JCjmmHIDLxRGxD_akynWWmmZm0cGoASi_6UOH8ljyRJyiErM2LW_fMyF3fo1qseFYkKcClJufjkecWVDyKUZ9BmhRhGYa2hCl-UBLoc1; CookieSession=436212140.47873.0000; bm_sz=E3306CDFD8FD32AE88E0319C3F5464A7~YAAQDXViaKVJYeaDAQAANbxw7BECMY9jDu0gn79aIlcFI5Ey3cRc15vg0UmPI6hxQt5bxEtWL4aJHJyh/DpSuZFhobtH5qwW40OKTV9mYCVJRks1Zmhfkg5nG5BgjXfQBMy7g9tVF6PQzXKB9spSXT0bYcR1ee4WyJjG47LlnCFBh0S+7ki+yIp5HKOOZj63ikKjjBRWHKasFEbSli3gaUp7aK9k/sSQ70eDFPkdN1p3oUAAQ96GIoPBRhvOM2MPSfRfhOEdofbMjRGtK3/19pJrdd8/W7gbZ2HTukF4fT1pSnuPreWMc19+~4539441~3551289; ak_bmsc=1AB51C81CB846EDFB2C0E78756100294~000000000000000000000000000000~YAAQDXViaMNJYeaDAQAAe8Bw7BFuorm6XUmei63qRXYYyX2Uj1oDw/GSS57VFn55tBcMJvCauj9xyy2vuc7CweExqMPcwJ3IvCywCYk90mmT3oPvh1QerPzaKV4c/tpH/CYln/GQ7HYh2Soe4OOsjOSV16pskNBBoFPqO3XpeZMnVuxiic0twdpqL/Re/4bhYEkwp6rJQFOn9ndFDHRDkvX4wRRvSXflH3bcaxITKy8ZxmDHO/ebO7Lj2PWmwKTkGBqpchDQ8qdT0CNoGPsrHBv2HCB+atlw6hu6bAdGoS6Pg2gxJebz/bJcw08rwwQC6eDGJd2fKd63iR+OOQctVvnBXhjpEfvnpS548PCCtnx6+MDqYTeVgzyUw45xxLMEKu38+t4g8SLRLuWSA3cQRR+EKc4ty2nDK+xZU5puR/BeHWFwaUTNCxi9/rMRlztkxluC/M4Ip9y3LuFnWx4y9eSqmadfsID/KA3+Ik3ZyVo5Gr10EJ5gVS5/AUo4xuemf9M3RC+WzouwVIhdlsBrb6ku7HMuzSYZR8/g; _gid=GA1.2.373860236.1666119155; persona=other; isAdmin=False; SCSessionId=msxlsaa2vjaibvfagzku5pfw; _abck=04A4F692A179B55485C116874EDEE06D~0~YAAQDXViaLFSYuaDAQAAxYWP7Agp4zUpxyLwfdi+oHYWSLWX+IQUVtn8PrVRoPbCtH92iuvRUf5iH6VI9qmFYqzZMKG3bgJrsM8BCqRxuca13ArRgItxEoKwLlEkM8cu9ixExUyze+OJx9FyWkfSeOW81hwZYOj8SDfsmxqvQV8v6YFDSVsIvvs798jIHCn0f/DXkVBpHvJbkaBLFr4kgKA+VoX9LPsJPC2mbrOO664B68UZRkRWPwuzLhjTVmbQs2fYlw71+6mh0QjgLKyeB3CUoi4UQXGmLt85ndoJMJ4SUHsKAZEwDPSF5Bd7q0Awt3R8HZWGGo8G4dKRL2z40UY5BizTymLQ1jeLJvIYFFE0YaKCwDL0mtifJDT5boOjtN4i6TWOoWyi3bnU4W4O+PQuv4+UjSk39EbFbMa+/g==~-1~-1~-1; _gat=1; .ASPXAUTH=AC42B12F143E0CBF4528704C02D86212A282BDDEFC661CB9D5ACA31BDCBCF8854929764FF906EA2B395BDC01352F75A68D89C8226C9961503154686749853AF1A9E1D8655ECB58F301DFA17D063E4CD3F1233CC6D66B1B3276082AEB4904E9DEC3047CE5DFF24073BA4CF5FCC73F2A5A18D48AF9B528A44B6CBC45976D72706C; _dc_gtm_UA-12130234-1=1; _ga_NKX0MWZ9Y6=GS1.1.1666121188.1.1.1666122598.0.0.0; _ga=GA1.2.1981082732.1665987663; bm_sv=2F78C6945FB3DB0178EC1922711093D2~YAAQLnViaD7gZOeDAQAA11Wl7BGj09p44/c2XWf7ezNJVaMsETQ/sXLxXY4MWXcJeS+Rwdogiegl8K3Vei7VyBAlVR1dXeaahl9w8mBT3k3BOwKwhc3FOMY/+nkIVWgNlhNa6rFZ13Z1gZ9KmMDxbrrZ6+FQ4CqaD51ZQEb/+FpNERnOF/jS/pZW/K/SH7O0JH4r2J3gqj3nzpvy2jPE4UuOnNv74V2HstkkSPkdyaMgcUJ9Sr3u8GMwIn4PuYkzVusLX10t+T0=~1",
	// 	  "Referer": "https://www.scottycameron.com/store/checkout/index/",
	// 	  "Referrer-Policy": "strict-origin-when-cross-origin"
	// 	},
	// 	"body": "ShippingOptions=6&AccountNumber=&ShippingMethod=&X-Requested-With=XMLHttpRequest",
	// 	"method": "POST"
	//   });
	reqUrl := "https://www.scottycameron.com/store/checkout/cartreview?shippingOptionId=6&shippingAddressId=" + t.Billing_Profile.BillingAddressId + "&shippingCode=2%20Day&additionalInstruction=undefined&isCalculateCart=true"

	data := [][]string{

		{"ShippingOptions", "6"},
		{"AccountNumber", ""},
		{"ShippingMethod=", ""},
		{"X-Requested-With", "XMLHttpRequest"},
	}

	headers := [][]string{
		{"accept", "*/*"},
		{"x-requested-with", "XMLHttpRequest"},
		{"accept-language", "en-US,en;q=0.9,la;q=0.8"},
		{"content-type", "application/x-www-form-urlencoded; charset=UTF-8"},
		{"authorization", t.Authorization},
		{"device-memory", "8"},
		{"sec-ch-device-memory", "8"},
		{"sec-ch-dpr", "1"},
		{"sec-ch-ua", t.Secchua},
		{"x-newrelic-id", "VQABWFZUCBAEXFRRAQkCVVc="},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-fetch-dest", "empty"},
		{"sec-fetch-mode", "cors"},
		{"sec-fetch-site", "same-origin"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", `https://www.scottycameron.com/store/checkout/index/`},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "POST",
		Data:            data,
		Headers:         headers,
		DecodeBody:      true,
		AdvancedUA:      false,
		FollowRedirects: false,
	}
	resp, err := t.Client.DoReq(*nreq)
	if err != nil {
		return ScottyRequestResult{
			Success: false,
			Error:   err,
		}
	}
	// use response to discover tax and shipping
	if strings.Contains(resp.Body, "txtTaxCost") {
		log.Println(t.Id, "Got Tax and Shipping Page Correctly", resp.Status)
		// get all value
		shippingEval, _ := utils.Between(resp.Body, `dynamic-shipping-amount">`, `<`)

		//log.Println("Shipping: ", shippingEval)
		shippingPrice := utils.ParseNum(shippingEval)
		log.Println("Shipping Price: ", shippingPrice)

		// calculate tax
		taxEval, _ := utils.Between(resp.Body, `"txtTaxCost">`, `<`)
		//log.Println("Tax: ", taxEval)

		taxPrice := utils.ParseNum(taxEval)
		log.Println("Tax Price: ", taxPrice)

		totalPriceEval, _ := utils.Between(resp.Body, `hdgOrderGrandTotal">`, `<`)

		//log.Println("Total: ", totalPriceEval)
		totalPrice := utils.ParseNum(totalPriceEval)
		log.Println("Total Price: ", totalPrice)

		originalPrice := t.PreLoadPrice
		log.Println("Original Price: ", originalPrice)

		// Determin Tax %
		// Formula = tax / (original Price + Shipping)
		taxPercent := (taxPrice / (originalPrice + shippingPrice)) * 100000000
		log.Println("Tax Percent Grabbed x 1000: ", taxPercent)
		// convert float32 to float64
		taxPercentFloat := float64(taxPercent)
		// round up to nearest number
		taxPercentFloat = math.Round(taxPercentFloat)
		log.Println("Tax Percent Final: ", taxPercentFloat/1000000)
		taxToUse := taxPercentFloat / 100000000
		t.TaxPercent = taxToUse
		shippingPriceFinal := float64(shippingPrice)

		t.ShippingPrice = fmt.Sprintf("%.2f", shippingPriceFinal)
		return ScottyRequestResult{Success: true}
	} else {
		log.Println(t.Id, "Failed Tax and Shipping Page", resp.Status)
		return ScottyRequestResult{Success: false}
	}
}

func (t *AceTask) GetCheckoutPage(init bool) ScottyCheckoutPageResult {
	reqUrl := `https://www.scottycameron.com/store/checkout/index/`

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"accept-language", "en-US,en;q=0.9,la;q=0.8"},
		{"sec-ch-ua", t.Secchua},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-ch-ua-platform", "\"Windows\""},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", "https://www.scottycameron.com/store/gallery-putters/"},
	}
	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "GET",
		Headers:         headers,
		DecodeBody:      true,
		AdvancedUA:      false,
		FollowRedirects: true,
	}
	resp, _ := t.Client.DoReq(*nreq)

	attempts := 0
	for attempts < 5 && !strings.Contains(resp.Body, "hdnCustomerGUID") {
		log.Println(t.Id, resp.Body)
		log.Println(t.Id, "Get checkout page Failed:", resp.Status, "Retrying...")
		resp, _ = t.Client.DoReq(*nreq)
		attempts++
	}
	if strings.Contains(resp.Body, "hdnCustomerGUID") {
		log.Println(t.Id, "Got Checkout Page!")
		// Get first name
		firstName, firstNameFound := utils.Between(resp.Body, `data-address-fname="`, `"`)
		if firstNameFound {
			log.Println(t.Id, "Found First Name", firstName)
			t.Billing_Profile.First_Name = firstName
		}
		// get last name
		lastName, lastNameFound := utils.Between(resp.Body, `data-address-lname="`, `"`)
		if lastNameFound {
			log.Println(t.Id, "Found Last Name", lastName)
			t.Billing_Profile.Last_Name = lastName
		}
		// Get street
		street, streetFound := utils.Between(resp.Body, `data-address-address1="`, `"`)
		if streetFound {
			log.Println(t.Id, "Found Street", street)
			t.Billing_Profile.Street = street
		}
		// Get City
		city, cityFound := utils.Between(resp.Body, `data-address-cityname="`, `"`)
		if cityFound {
			log.Println(t.Id, "Found City", city)
			t.Billing_Profile.City = city
		}
		// Get Zipcode
		zipcode, zipcodeFound := utils.Between(resp.Body, `data-address-postalcode="`, `"`)
		if zipcodeFound {
			log.Println(t.Id, "Found Zipcode", zipcode)
			t.Billing_Profile.Zip = zipcode
		}
		// Get State
		state, stateFound := utils.Between(resp.Body, `data-address-statecode="`, `"`)
		if stateFound {
			log.Println(t.Id, "Found State", state)
			t.Billing_Profile.State = state
		}
		// Get phone
		phone, phoneFound := utils.Between(resp.Body, `address-phonenumber">Ph: `, `</p>`)
		if phoneFound {
			log.Println(t.Id, "Found Phone", phone)
			t.Billing_Profile.Phone = phone
		}
		// Get address id
		addressId, addressIdFound := utils.Between(resp.Body, `data-addressId="`, `"`)
		if addressIdFound {
			log.Println(t.Id, "Found Address Id", addressId)
			t.Billing_Profile.BillingAddressId = addressId
			t.Billing_Profile.ShippingAddressId = addressId
		}

		customerGUID := utils.GetHtmlVal(resp.Body, "hdnCustomerGUID")
		log.Println(t.Id, "Found CustomerGUID", customerGUID)
		// Empty GUID is normal somehow
		authorization := utils.GetHtmlVal(resp.Body, "hdnPaymentApiResponseHeader")
		log.Println(t.Id, "Found Authorization", authorization)
		SubTotalHTML, subFound := utils.Between(resp.Body, `cart-result">`, `</p>`)
		subSplit := strings.Split(SubTotalHTML, "$")[1]
		subTotal := float64(utils.ParseNum(subSplit))
		// extra safety
		log.Println(t.Id, "Found SubTotal", subTotal)
		subTotalFinal := math.Trunc(subTotal*100) / 100

		subFinal := fmt.Sprintf("%.2f", subTotalFinal)
		t.PreLoadPrice = float32(subTotalFinal)
		log.Println(t.Id, "Found Sub-Total", subTotal)
		if init {
			return ScottyCheckoutPageResult{
				Success: true,
			}
		}
		if utils.ParseNum(subSplit) < utils.ParseNum(t.Min_Ace_Price) || utils.ParseNum(subSplit) < 2500 {
			log.Println(t.Id, "Subtotal is less than min price, Clearing cart")
			return ScottyCheckoutPageResult{
				Success: false,
				Error:   nil,
			}
		}

		// get subtotal
		log.Println(t.Id, "Calculating Total")
		// Check for profitability
		itemname, itemnameFound := utils.Between(resp.Body, `"cart-item-title"`, `</a>`)
		if itemnameFound {
			// Check if item is profitable
			if utils.CheckClub(itemname, subTotalFinal) {
				// found higher profit item
				log.Println(t.Id, "Found desirable item", itemname)
				// see if pid exists in good pids, if not add it
				if !utils.ContainsInt(GoodPids, t.PidChosen) {
					GoodPids = append(GoodPids, t.PidChosen)
				}

			} else {
				// found lower profit item
				LessDesirables = append(LessDesirables, t.PidChosen)
				log.Println(t.Id, "Found less desirable item", itemname)
				return ScottyCheckoutPageResult{
					Success: false,
					Error:   nil,
				}
			}
		}

		if authorization != "" && subFinal != "0.00" && subFound {
			log.Println(t.Id, "GOT CHECKOUT PAGE INFO SUCCESS!")
			t.CustomerGUID = customerGUID
			t.Authorization = authorization
			t.SubTotal = subFinal
			total := (utils.ParseNum(subFinal) + utils.ParseNum(t.ShippingPrice)) * (1 + float32(t.TaxPercent))
			// trim to 2 decimals
			total64 := float64(total)
			totalFinal := math.Trunc(total64*100) / 100
			t.Total = fmt.Sprintf("%.2f", totalFinal)
			log.Println(t.Id, "Found Total", t.Total)
			// convert float to string

		} else {
			log.Println(t.Id, "ERROR GETTING CHECKOUT INFO")
			log.Println(resp.Body)
			return ScottyCheckoutPageResult{
				Success: false,
				Error:   nil,
			}
		}

		return ScottyCheckoutPageResult{
			Success: true,
			Error:   nil,
		}
	} else {
		log.Println(t.Id, "CHECKOUT PAGE FAILED")
		log.Println(t.Id, resp.Body)
		return ScottyCheckoutPageResult{
			Success: false,
			Error:   nil,
		}
	}

}

func (t *AceTask) PayNow() ScottyRequestResult {
	// If backup then use backup card info
	cardNum := t.Billing_Profile.Card_Number
	cardExpM := t.Billing_Profile.Card_Exp_MM
	cardExpY := t.Billing_Profile.Card_Exp_YY
	cardType := strings.ToUpper(t.Billing_Profile.Card_Type)
	cardSecurity := t.Billing_Profile.Card_Security

	if t.UseBackup {
		cardNum = t.Billing_Profile.Card_Number_Backup
		cardExpM = t.Billing_Profile.Card_Exp_MM_Backup
		cardExpY = t.Billing_Profile.Card_Exp_YY_Backup
		cardType = strings.ToUpper(t.Billing_Profile.Card_Type_Backup)
		cardSecurity = t.Billing_Profile.Card_Security_Backup
	}
	reqUrl := "https://payment.scottycameron.com/payment/PayNow?callback=?"
	// convert float to string

	// string to upercase

	data := [][]string{

		{"GatewayType", "cybersource"},
		{"BillingCity", t.Billing_Profile.City},
		{"BillingCountryCode", "US"},
		{"BillingFirstName", t.Billing_Profile.First_Name},
		{"BillingLastName", t.Billing_Profile.Last_Name},
		{"BillingPhoneNumber", t.Billing_Profile.Phone},
		{"BillingPostalCode", t.Billing_Profile.Zip},
		{"BillingStateCode", t.Billing_Profile.State},
		{"BillingStreetAddress1", t.Billing_Profile.Street},
		{"BillingStreetAddress2", t.Billing_Profile.Unit},
		{"BillingEmailId", t.Billing_Profile.Shipping_Email},
		{"ShippingCost", t.ShippingPrice},
		{"ShippingCity", t.Billing_Profile.City},
		{"ShippingCountryCode", "US"},
		{"ShippingFirstName", t.Billing_Profile.First_Name},
		{"ShippingLastName", t.Billing_Profile.Last_Name},
		{"ShippingPhoneNumber", t.Billing_Profile.Phone},
		{"ShippingPostalCode", t.Billing_Profile.Zip},
		{"ShippingStateCode", t.Billing_Profile.State},
		{"ShippingStreetAddress1", t.Billing_Profile.Street},
		{"ShippingStreetAddress2", t.Billing_Profile.Unit},
		{"ShippingEmailId", t.Billing_Profile.Shipping_Email},
		{"SubTotal", t.SubTotal},
		{"Total", t.Total},
		{"Discount", "0"},
		{"PaymentToken", ""},
		{"CardNumber", cardNum},
		{"CardExpirationMonth", cardExpM},
		{"CardExpirationYear", "20" + cardExpY},
		{"GatewayCurrencyCode", "USD"},
		{"CardType", cardType},
		{"PaymentSettingId", "3"},
		{"IsAnonymousUser", "false"},
		{"IsSaveCreditCard", "false"},
		{"CardHolderName", t.Billing_Profile.First_Name + " " + t.Billing_Profile.Last_Name},
		{"CustomerGUID", t.CustomerGUID},
		{"PaymentCode", "CyberSource"},
		{"OrderId", ""},
		{"CardSecurityCode", cardSecurity},
	}
	log.Println(t.Id, "PAYNOW DATA", data)
	headers := [][]string{
		{"accept", "*/*"},
		{"x-requested-with", "XMLHttpRequest"},
		{"accept-language", "en-US,en;q=0.9,la;q=0.8"},
		{"content-type", "application/x-www-form-urlencoded; charset=UTF-8"},
		{"authorization", t.Authorization},
		{"device-memory", "8"},
		{"sec-ch-device-memory", "8"},
		{"sec-ch-dpr", "1"},
		{"sec-ch-ua", t.Secchua},
		{"x-newrelic-id", "VQABWFZUCBAEXFRRAQkCVVc="},
		{"sec-ch-ua-mobile", "?0"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "none"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"viewport-width", "1920"},
		{"accept-encoding", "gzip, deflate, br"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", `https://www.scottycameron.com/`},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "POST",
		Data:            data,
		Headers:         headers,
		DecodeBody:      true,
		AdvancedUA:      false,
		FollowRedirects: false,
	}
	resp, err := t.Client.DoReq(*nreq)
	if err != nil {
		return ScottyRequestResult{
			Success: false,
			Error:   err,
		}
	}
	if strings.Contains(resp.Body, "CustomerProfileId") {
		// get CustomerProfileId && CustomerPaymentProfileId
		log.Println(t.Id, "PAYNOW SUCCESS!")
		payNowResponse := PayNowResponse{}
		log.Println(t.Id, "Pay Now Response: ", resp.Body)
		if err := json.Unmarshal([]byte(resp.Body), &payNowResponse); err != nil {
			log.Println(err)
			return ScottyRequestResult{
				Success: false,
				Error:   err,
			}
		}
		t.CustomerProfileId = payNowResponse.GatewayResponse.CustomerProfileId
		t.CustomerPaymentProfileId = payNowResponse.GatewayResponse.CustomerPaymentProfileId
		log.Println(t.Id, "CustomerProfileId: ", t.CustomerProfileId)
		log.Println(t.Id, "CustomerPaymentProfileId: ", t.CustomerPaymentProfileId)
		return ScottyRequestResult{
			Success: true,
			Error:   nil,
		}

	} else {
		log.Println(t.Id, "PAYNOW FAILED, Status: ", resp.Status)
		return ScottyRequestResult{
			Success: false,
			Error:   nil,
		}
	}
}

func (t *AceTask) SubmitOrder(attempt int) ScottyRequestResult {
	// If backup then use backup card info
	cardSecurity := t.Billing_Profile.Card_Security
	// get last 4 digits of credit card
	last4 := t.Billing_Profile.Card_Number[len(t.Billing_Profile.Card_Number)-4:]
	if t.UseBackup {
		last4 = t.Billing_Profile.Card_Number_Backup[len(t.Billing_Profile.Card_Number_Backup)-4:]
	}
	reqUrl := "https://www.scottycameron.com/store/checkout/submitorder/"
	log.Println(t.Id, "SUBMIT ORDER Attempt ", attempt)
	hcapToken := ""
	if attempt == 0 {
		cap := SavedCaptcha{}
		pudge.Get(CAPTCHA_FILE, (t.Id + "main"), &cap)
		hcapToken = cap.Token
	} else {
		cap := SavedCaptcha{}
		pudge.Get(CAPTCHA_FILE, (t.Id + "backup"), &cap)
		hcapToken = cap.Token
	}

	if hcapToken == "" {
		log.Println(t.Id, "No hcap token in submit order")
		hcapToken = aycd.Service.HcapInvisibleSolve("https://www.scottycameron.com/store/checkout/index/#!", "b1e71288-2cd3-4bc9-b512-47116a3397ab", t.Id, t.Billing_Profile.Proxy, t.Billing_Profile.User_Agent.String)
	}
	log.Println(t.Id, "Hcap Token: ", hcapToken)
	data := [][]string{

		{"PaymentSettingId", "3"},
		{"PaymentCode", "CyberSource"},
		{"CustomerProfileId", t.CustomerProfileId},
		{"CustomerPaymentId", t.CustomerPaymentProfileId},
		{"CustomerShippingAddressId", ""},
		{"CustomerGuid", t.CustomerGUID},
		{"ShippingAddressId", t.Billing_Profile.ShippingAddressId},
		{"BillingAddressId", t.Billing_Profile.BillingAddressId},
		{"ShippingOptionId", "6"},
		{"AdditionalInstruction", ""},
		{"CreditCardNumber", last4},
		{"CardSecurityCode", cardSecurity},
		{"Total", t.Total},
		{"SubTotal", t.SubTotal},
		{"AccountNumber", ""},
		{"ShippingMethod", ""},
		{"OrderNumber", ""},
		{"Custom1", hcapToken},
		{"Custom2", "1"},
	}

	headers := [][]string{
		{"accept", "*/*"},
		{"x-requested-with", "XMLHttpRequest"},
		{"accept-language", "en-US,en;q=0.9,la;q=0.8"},
		{"content-type", "application/x-www-form-urlencoded; charset=UTF-8"},
		{"sec-ch-ua", t.Secchua},
		{"x-newrelic-id", "VQABWFZUCBAEXFRRAQkCVVc="},
		{"origin", "https://www.scottycameron.com"},
		{"sec-ch-ua-platform", `"Windows"`},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-mode", "cors"},
		{"sec-fetch-dest", "empty"},
		{"sec-ch-ua-mobile", "?0"},
		{"viewport-width", "1920"},
		{"accept-encoding", "gzip, deflate, br"},
		{"user-agent", t.Billing_Profile.User_Agent.String},

		{"referer", "https://www.scottycameron.com/store/checkout/index/"},
	}

	nreq := &nhttp.NhttpReq{
		Url:             reqUrl,
		Method:          "POST",
		Data:            data,
		Headers:         headers,
		DecodeBody:      true,
		AdvancedUA:      false,
		FollowRedirects: false,
	}
	resp, err := t.Client.DoReq(*nreq)
	log.Println(t.Id, resp.Body)
	if err != nil {
		return ScottyRequestResult{
			Success: false,
			Error:   err,
		}
	}
	if resp.Status == 200 {
		if !strings.Contains(resp.Body, "error") {
			return ScottyRequestResult{
				Success: true,
				Error:   nil,
			}
		} else if strings.Contains(resp.Body, "out of stock") {
			log.Println(t.Id, "SUBMIT ORDER OOS Blocking Item, Status: ", resp.Status)
			t.PidOOS = true
			return ScottyRequestResult{
				Success: false,
				Error:   nil,
			}
		} else {
			log.Println(t.Id, "SUBMIT ORDER FAILED, Status: ", resp.Status)
			return ScottyRequestResult{
				Success: false,
				Error:   nil,
			}
		}
	} else {
		return ScottyRequestResult{
			Success: false,
			Error:   nil,
		}
	}
}
