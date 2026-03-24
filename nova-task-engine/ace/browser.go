package ace

import (
	"fmt"
	"log"
	"math"
	"nova-task-engine/utils"
	"strings"

	"github.com/go-rod/stealth"
	"github.com/playwright-community/playwright-go"
)

func (t *AceTask) BrowserCheckout(init bool, items []ScottyItem) (string, bool, error) {
	defer func() {
		if r := recover(); r != nil {
			log.Println("Recovered browser Error:", r)
		}
	}()
	log.Println(t.Id, " Starting Playwright with proxy: ", t.Billing_Profile.Proxy)
	pw, err := playwright.Run()
	if err != nil {
		log.Println("could not start playwright: ", err)
		if err = pw.Stop(); err != nil {
			log.Fatalf("could not stop Playwright: %v", err)
		}
		return "", false, err

	}
	options := playwright.BrowserTypeLaunchOptions{Headless: playwright.Bool(false), ExecutablePath: playwright.String(t.ChromePath)}

	if t.Billing_Profile.Proxy != "" && t.Billing_Profile.Proxy != "Local IP" {
		proxySplit := strings.Split(t.Billing_Profile.Proxy, ":")
		proxyUrl := (`http://` + proxySplit[0] + `:` + proxySplit[1])
		if len(proxySplit) == 2 {
			options = playwright.BrowserTypeLaunchOptions{Headless: playwright.Bool(false), Proxy: &playwright.BrowserTypeLaunchOptionsProxy{Server: playwright.String(proxyUrl)}, ExecutablePath: playwright.String(t.ChromePath)}
		} else {
			proxyUserName := proxySplit[2]
			ProxyPassword := proxySplit[3]
			log.Println(t.Id, " ProxyUrl: ", proxyUrl, " ProxyUserName: ", proxyUserName, " ProxyPassword: ", ProxyPassword)
			options = playwright.BrowserTypeLaunchOptions{Headless: playwright.Bool(false), Proxy: &playwright.BrowserTypeLaunchOptionsProxy{Server: playwright.String(proxyUrl), Username: playwright.String(proxyUserName), Password: playwright.String(ProxyPassword)}, ExecutablePath: playwright.String(t.ChromePath)}
		}

		//options := playwright.BrowserTypeLaunchOptions{Headless: playwright.Bool(false)}
	}
	browser, err := pw.Chromium.Launch(options)
	if err != nil {
		log.Println("could not launch browser: ", err)
		if err = browser.Close(); err != nil {
			log.Fatalf("could not close browser: %v", err)
		}
		if err = pw.Stop(); err != nil {
			log.Fatalf("could not stop Playwright: %v", err)
		}
		return "", false, err

	}
	// build cookies

	context, err := browser.NewContext()
	if err != nil {
		log.Println("could not create context: ", err)
		if err = browser.Close(); err != nil {
			log.Fatalf("could not close browser: %v", err)
		}
		if err = pw.Stop(); err != nil {
			log.Fatalf("could not stop Playwright: %v", err)
		}
		return "", false, err
	}

	for name, cookie := range t.Billing_Profile.CookiesObject {
		if cookie.Value != "" && cookie.Value != `""` {
			log.Println(t.Id, " Adding cookie: ", name, " value: ", cookie.Value)
			samesite := playwright.SameSiteAttributeNone
			if cookie.SameSite == "Strict" {
				samesite = playwright.SameSiteAttributeStrict
			} else if cookie.SameSite == "Lax" {
				samesite = playwright.SameSiteAttributeLax
			}
			context.AddCookies(playwright.BrowserContextAddCookiesOptionsCookies{Name: playwright.String(cookie.Name), Value: playwright.String(cookie.Value), Domain: playwright.String(cookie.Domain), Path: playwright.String(cookie.Path), Expires: playwright.Float(cookie.Expires), Secure: playwright.Bool(cookie.Secure), SameSite: samesite})
		}
	}

	page, err := context.NewPage()

	if err != nil {
		log.Println("could not create page: ", err)
		if err = browser.Close(); err != nil {
			log.Fatalf("could not close browser: %v", err)
		}
		if err = pw.Stop(); err != nil {
			log.Fatalf("could not stop Playwright: %v", err)
		}
		return "", false, err
	}
	if err := page.AddInitScript(playwright.PageAddInitScriptOptions{
		Script: playwright.String(stealth.JS),
	}); err != nil {
		log.Println("Stealth Evasion failed: ", err)
	}
	// wait until netowrk idle
	if init {
		if _, err = page.Goto("https://www.scottycameron.com/store/gallery-putters/"); err != nil {
			log.Println("could not goto: ", err)
			if err = browser.Close(); err != nil {
				log.Fatalf("could not close browser: %v", err)
			}
			if err = pw.Stop(); err != nil {
				log.Fatalf("could not stop Playwright: %v", err)
			}
			return "", false, err
		}
		log.Println("Going to url: ", "https://www.scottycameron.com/store/gallery-putters/")
	}

	attempts := 0
	// for 10 attempts try to pre-cart
	for attempts < 5 {
		log.Println(t.Id, " Attempting Pre-Cart ATC, Attempt: ", attempts)

		// Atc fast test item
		// get random item from list
		item := items[utils.RandInt(0, len(items)-1)]
		log.Println(t.Id, " Atc fast test item: ", item.Name, " sku: ", item.Sku, " Pid: ", item.ProductId)
		fastAtcResult := t.FastAtc(item)
		if fastAtcResult.Error != nil {
			log.Println(t.Id, " Could not initiate with fast atc: ", fastAtcResult.Error)
		}
		if !fastAtcResult.Success {
			log.Println(t.Id, " Fast ATC failed to Pre-Cart : ", fastAtcResult.Error)
		} else {
			log.Println(t.Id, " Fast ATC Pre-Cart SUCCESS!")
			break
		}
		attempts++
	}
	// go to checkout page
	attempts = 0
	for attempts < 3 {
		if _, err = page.Goto("https://www.scottycameron.com/store/checkout/index/#!"); err != nil {
			log.Println("could not goto: ", err)
			if err = browser.Close(); err != nil {
				log.Fatalf("could not close browser: %v", err)
			}
			if err = pw.Stop(); err != nil {
				log.Fatalf("could not stop Playwright: %v", err)
			}
			return "", false, err
		}
		// event listener for hcaptcha

		log.Println("Going to url: ", "https://www.scottycameron.com/store/checkout/index/#!")

		page.WaitForSelector("#radioPaymentProviders1")

		// add card name
		page.WaitForSelector("#CardHolderName")
		page.Mouse().Move(float64(utils.RandInt(200, 1200)), float64(utils.RandInt(200, 600)), playwright.MouseMoveOptions{Steps: playwright.Int(utils.RandInt(10, 60))})
		page.Click("#CardHolderName")
		page.Type("#CardHolderName", (t.Billing_Profile.First_Name + " " + t.Billing_Profile.Last_Name), playwright.PageTypeOptions{Delay: playwright.Float(float64(utils.RandInt(50, 150)))})
		page.Mouse().Move(float64(utils.RandInt(300, 1200)), float64(utils.RandInt(350, 900)), playwright.MouseMoveOptions{Steps: playwright.Int(utils.RandInt(10, 60))})
		utils.Delay(100)
		// choose card type
		if init {
			// use bad card types to prompt captcha
			if t.Billing_Profile.Card_Type == "mastercard" {
				page.Click("#radioPaymentProviders0")
			} else if t.Billing_Profile.Card_Type == "amex" {
				page.Click("#radioPaymentProviders2")
			} else {
				page.Click("#radioPaymentProviders1")

			}
		} else {
			// use proper card types
			if t.Billing_Profile.Card_Type == "mastercard" {
				page.Click("#radioPaymentProviders1")
			} else if t.Billing_Profile.Card_Type == "amex" {
				page.Click("#radioPaymentProviders2")
			}
		}
		// add number
		page.Mouse().Move(float64(utils.RandInt(300, 1200)), float64(utils.RandInt(350, 1000)), playwright.MouseMoveOptions{Steps: playwright.Int(utils.RandInt(10, 60))})
		page.Click("#CredidCardNumber")
		page.Type("#CredidCardNumber", t.Billing_Profile.Card_Number, playwright.PageTypeOptions{Delay: playwright.Float(float64(utils.RandInt(50, 150)))})
		utils.Delay(100)
		// add month
		page.Mouse().Move(float64(utils.RandInt(300, 1200)), float64(utils.RandInt(400, 1000)), playwright.MouseMoveOptions{Steps: playwright.Int(utils.RandInt(10, 60))})
		page.Click("#CredidCardExpMonth")
		page.Type("#CredidCardExpMonth", t.Billing_Profile.Card_Exp_MM, playwright.PageTypeOptions{Delay: playwright.Float(float64(utils.RandInt(50, 150)))})
		utils.Delay(100)
		// add year
		page.Mouse().Move(float64(utils.RandInt(300, 1200)), float64(utils.RandInt(500, 1200)), playwright.MouseMoveOptions{Steps: playwright.Int(utils.RandInt(10, 60))})
		page.Click("#CredidCardExpYear")
		page.Type("#CredidCardExpYear", ("20" + t.Billing_Profile.Card_Exp_YY), playwright.PageTypeOptions{Delay: playwright.Float(float64(utils.RandInt(50, 150)))})
		utils.Delay(100)
		page.Mouse().Move(float64(utils.RandInt(300, 1200)), float64(utils.RandInt(600, 1200)), playwright.MouseMoveOptions{Steps: playwright.Int(utils.RandInt(10, 60))})
		page.Click("#CredidCardCVCNumber")
		page.Type("#CredidCardCVCNumber", t.Billing_Profile.Card_Security, playwright.PageTypeOptions{Delay: playwright.Float(float64(utils.RandInt(50, 150)))})
		utils.Delay(100)
		page.Mouse().Move(float64(utils.RandInt(300, 1200)), float64(utils.RandInt(600, 1200)), playwright.MouseMoveOptions{Steps: playwright.Int(utils.RandInt(10, 60))})
		// agree to terms
		page.Evaluate(`$("#checkoutTermsAndConditions-Box").click()`)
		// click checkout button
		// grab hcap token
		page.Mouse().Move(float64(utils.RandInt(300, 400)), float64(utils.RandInt(800, 1200)), playwright.MouseMoveOptions{Steps: playwright.Int(utils.RandInt(10, 60))})
		// Calculate Shipping and Tax for request checkout later
		if init {
			shippingEval, _ := page.Evaluate(`$("#dynamic-shipping-amount").text()`)

			//log.Println("Shipping: ", shippingEval)
			shippingPrice := utils.ParseNum(shippingEval.(string))
			log.Println("Shipping Price: ", shippingPrice)

			// calculate tax
			taxEval, _ := page.Evaluate(`$("#summary-details > div:nth-child(3) > div.col-xs-6.col-md-4.nopadding.align-right").text()`)
			//log.Println("Tax: ", taxEval)

			taxPrice := utils.ParseNum(taxEval.(string))
			log.Println("Tax Price: ", taxPrice)

			totalPriceEval, _ := page.Evaluate(`$("#dynamic-order-total > h2").text()`)

			//log.Println("Total: ", totalPriceEval)
			totalPrice := utils.ParseNum(totalPriceEval.(string))
			log.Println("Total Price: ", totalPrice)

			originalPriceEval, _ := page.Evaluate(`$("#cart-review-content > div > div > div.col-xs-12.nopadding.cart-products > table > tbody > tr > td.cart-item-total > div.col-xs-12.nopadding.cart-result").text()`)
			//log.Println("Original Price: ", originalPriceEval)

			originalPrice := utils.ParseNum(originalPriceEval.(string))
			log.Println("Original Price: ", originalPrice)

			// Determin Tax %
			// Formula = tax / (original Price + Shipping)
			taxPercent := (taxPrice / (originalPrice + shippingPrice)) * 1000
			log.Println("Tax Percent Grabbed x 1000: ", taxPercent)
			// convert float32 to float64
			taxPercentFloat := float64(taxPercent)
			// round up to nearest number
			taxPercentFloat = math.Round(taxPercentFloat)
			log.Println("Tax Percent Final: ", taxPercentFloat/10)
			taxToUse := taxPercentFloat / 1000
			t.TaxPercent = taxToUse
			shippingPriceFinal := math.Trunc(float64(shippingPrice)*100) / 100

			t.ShippingPrice = fmt.Sprintf("%.2f", shippingPriceFinal)
			log.Println("Setting Tax Percent and Shipping: ", t.TaxPercent, t.ShippingPrice)
			// Get Shipping Adr to use for later
			log.Println("Getting Shipping Address")
			shippingAdrEval, _ := page.Evaluate(`$("#ShippingAddress").val()`)
			//log.Println("Shipping Eval: ", shippingAdrEval)
			t.Billing_Profile.ShippingAddressId = shippingAdrEval.(string)
			log.Println("Shipping Address: ", t.Billing_Profile.ShippingAddressId)
			// Get Billing Adr to use for later
			log.Println("Getting Billing Address")
			billingAdrEval, _ := page.Evaluate(`$("#BillingAddress").val()`)
			//log.Println("Billing Eval: ", billingAdrEval)
			t.Billing_Profile.BillingAddressId = billingAdrEval.(string)
			log.Println("Billing Address: ", t.Billing_Profile.BillingAddressId)

		}
		//utils.Delay(111111111)
		if init {
			// use bad card types to prompt captcha
			// has to be done late for amex because of cvv number difference
			if t.Billing_Profile.Card_Type == "amex" {
				page.Click("#radioPaymentProviders1")
			}
		}
		page.Click("#btnCompleteCheckout")
		// utils.Delay(1000)
		// wait for hcap token
		// return it
		log.Println("Waiting for Hcap response")
		// set default timeout for playwright
		page.SetDefaultTimeout(15000)
		hcapResp := page.WaitForResponse("https://hcaptcha.com/getcaptcha/b1e71288-2cd3-4bc9-b512-47116a3397ab")
		log.Println("Hcap Response recieved")
		hcapResp.Finished()
		log.Println("Hcap Response finished")
		body, err := hcapResp.Text()
		if err != nil {
			log.Println("could not get hcap text: ", err)
			if err = browser.Close(); err != nil {
				log.Fatalf("could not close browser: %v", err)
			}
			if err = pw.Stop(); err != nil {
				log.Fatalf("could not stop Playwright: %v", err)
			}
			return "", false, err
		}
		log.Println("Hcap Response text: ", body)
		hCapToken, found := utils.Between(body, `generated_pass_UUID":"`, `","`)
		log.Println("Hcap Token: ", hCapToken)

		if hCapToken != "" && found {
			pw.Stop()
			return hCapToken, true, nil
		} else {
			pw.Stop()
			return "", true, nil
		}
		log.Println("Retrying checkout page")
		attempts++
	}
	log.Println("FAILED CHECKOUT PAGE MAX TIMES OR TIME IS TOO LATE, DESPERATION MODE ENGAGED!")
	pw.Stop()
	return "", false, nil
}
