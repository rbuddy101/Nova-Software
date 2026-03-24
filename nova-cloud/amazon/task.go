package amazon

import (
	"encoding/json"
	"log"
	db "nova-cloud/database"
	"nova-cloud/nhttp"
	"nova-cloud/notifications"
	"nova-cloud/structs"
	"nova-cloud/utils"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/recoilme/pudge"
)

var amzn = "https://www.amazon.com"
var regPrice = regexp.MustCompile(`a-color-price">.*?(\r\n|\r|\n)(.*)`)

const MAX_ATC_ATTEMPT = 25
const MAX_CHECKOUT_ATTEMPT = 25
const ATTEMPT_DELAY = 1000
const TASK_FILE = "./db/tasks"

func (t *AmazonTask) StartTask(item structs.NovaItem, offerId string) structs.CheckoutResult {
	defer func() {
		if r := recover(); r != nil {
			log.Println("Recovered task Error:", r)
		}
	}()

	notifications.CloudLog(t.Account, structs.AccountLog{
		Type:    "log",
		Message: "Checkout Attempt - Sku: " + item.Sku,
	})
	t.Running = true
	t.Success = false
	t.Item = item
	t.Sku = item.Sku
	t.OfferId = offerId
	t.IsPS5Task = t.isPS5Task()
	t.update()

	// * Amz sauce
	checkout := t.roachSauceSafe()
	// t.roachSauce()

	// * Clear cart
	t.clearCart()

	// * Finish task
	t.updateFinal()

	return checkout
}
func StartTempTask(pTask *AmazonTask, item structs.NovaItem, offerId string) structs.CheckoutResult {
	tmpTask := &AmazonTask{
		Running: false,
		Temp:    true,
		Account: pTask.Account,
		Client: &nhttp.NhttpClient{
			Jar: &nhttp.CookieJar{},
		},
	}
	tmpTask.Client.Jar.ImportCookies(pTask.Account.CookieString)
	return tmpTask.StartTask(item, offerId)
}

func (t *AmazonTask) roachSauceSafe() structs.CheckoutResult {
	cartResult := structs.CartResult{}
	coResult := structs.CheckoutResult{}
	savedCart := t.getSavedCart()
	usedSavedCart := false

	if savedCart.Sku == "" {
		cartResult = t.addToCart()
		t.tlog("Cart[", cartResult.Method, "]", "Success:", cartResult.Success, "Attempts", strconv.Itoa(cartResult.Attempts), "StatusCode:", cartResult.StatusCode)
	} else {
		cartResult = savedCart
		usedSavedCart = true
		t.tlog("SAVED Cart[", cartResult.Method, "]", "Success:", cartResult.Success, "StatusCode:", cartResult.StatusCode)
	}
	if !cartResult.Success {
		t.updateFinal()
		return coResult
	}

	coResult = t.checkout(cartResult)
	t.tlog("Checkout[", coResult.Method, "]", "Success:", coResult.Success, "Attempts", strconv.Itoa(coResult.Attempts), "StatusCode:", coResult.StatusCode)
	if coResult.Success {
		t.afterCheckout(coResult)
	} else if !usedSavedCart {
		db.SaveCart(t.Account.SubscriptionID, cartResult)
	}

	if usedSavedCart {
		// * Delete saved cart if checkout fails?
		db.RemoveCart(t.Account.SubscriptionID, t.Sku)
	} else {
		// * Save cart analytics for new carts
		db.SaveCartAnal(cartResult, t.Account)
	}

	// * Save latest csrf to db
	if cartResult.CSRF != "" {
		db.SaveCsrf(t.Account.SubscriptionID, cartResult)
	}
	return coResult
}
func (t *AmazonTask) addToCart() structs.CartResult {
	cartResult := structs.CartResult{}

	for i := 0; i < MAX_ATC_ATTEMPT && !cartResult.Success; i++ {
		num := i % 4
		// * Skip turbo if we are teen/business
		if !t.Account.CanTurbo && num == 0 {
			i++
			num = 1
		}
		switch num {
		case 0:
			cartResult = t.turboInit()
		case 1:
			cartResult = t.buyboxNew()
		case 2:
			cartResult = t.buybox(0)
		case 3:
			cartResult = t.buybox(1)
		}
		if cartResult.PrimePopup {
			t.RemovePrimePopup()
			t.tlog("Solved prime popup")
		}
		// t.tlog("Cart[", cartResult.Method, "]", "Success:", cartResult.Success, "StatusCode:", cartResult.StatusCode)
		cartResult.Attempts = i + 1
		utils.DelayR(ATTEMPT_DELAY-250, ATTEMPT_DELAY)
	}
	return cartResult
}
func (t *AmazonTask) checkout(cartResult structs.CartResult) structs.CheckoutResult {
	turbo := strings.Contains(cartResult.Method, "turbo")
	coResult := structs.CheckoutResult{}

	// * Special ps5 buffers
	buffer := 0
	if t.IsPS5Task {
		buffer = 35
	}
	for i := 0; i < MAX_CHECKOUT_ATTEMPT+buffer && !coResult.Success; i++ {

		if turbo {
			coResult = t.turboCheckout(cartResult)
		} else {
			// switch i % 2 {
			// case 0:
			// 	coResult = t.checkoutDecoupGet(cartResult)
			// case 1:
			coResult = t.buyboxCheckout(cartResult)
			// }
		}
		if coResult.Captcha {
			t.tlog("Checkout[", coResult.Method, "]", "Hit captcha page", "StatusCode:", coResult.StatusCode)
		}
		// t.tlog("Checkout[", coResult.Method, "]", "Success:", coResult.Success, "StatusCode:", coResult.StatusCode)
		coResult.Attempts = i + 1
		utils.DelayR(ATTEMPT_DELAY-250, ATTEMPT_DELAY)
	}
	return coResult
}

func (t *AmazonTask) routineBuybox() structs.CheckoutResult {
	var bbCheckout structs.CheckoutResult
	var bbCart structs.CartResult

	for i := 0; t.CartAttempts < MAX_ATC_ATTEMPT && !bbCart.Success && !t.Success; i++ {
		switch i % 3 {
		case 0:
			bbCart = t.buyboxNew()
		case 1:
			bbCart = t.buybox(0)
		case 2:
			bbCart = t.buybox(1)
		}

		if bbCart.PrimePopup {
			t.RemovePrimePopup()
		}
		t.CartAttempts++
		t.tlog("Cart[", bbCart.Method, "]", "Success:", bbCart.Success, "StatusCode:", bbCart.StatusCode)
		utils.Delay(ATTEMPT_DELAY)
	}

	if !bbCart.Success {
		return bbCheckout
	}

	for i := 0; t.CheckoutAttempts < MAX_CHECKOUT_ATTEMPT && !bbCheckout.Success && !t.Success; i++ {
		switch i % 2 {
		case 0:
			bbCheckout = t.checkoutDecoupGet(bbCart)
		case 1:
			bbCheckout = t.buyboxCheckout(bbCart)
		}
		t.CheckoutAttempts++
		t.tlog("Checkout[", bbCheckout.Method, "]", "Success:", bbCheckout.Success, "StatusCode:", bbCheckout.StatusCode)
		utils.Delay(ATTEMPT_DELAY)
	}

	if bbCheckout.Success {
		t.Success = true
	}

	// * Save latest csrf to db
	if bbCart.CSRF != "" {
		db.SaveCsrf(t.Account.SubscriptionID, bbCart)
	}
	return bbCheckout
}
func (t *AmazonTask) routineTurbo() structs.CheckoutResult {
	var turboCheckout structs.CheckoutResult
	var turboCart structs.CartResult

	for t.CartAttempts < MAX_ATC_ATTEMPT && !turboCart.Success && !t.Success {
		turboCart = t.turboInit()
		t.CartAttempts++
		t.tlog("Cart[", turboCart.Method, "]", "Success:", turboCart.Success, "StatusCode:", turboCart.StatusCode)
		utils.Delay(ATTEMPT_DELAY)
	}

	if !turboCart.Success {
		return turboCheckout
	}

	for i := 0; t.CheckoutAttempts < MAX_CHECKOUT_ATTEMPT && !turboCheckout.Success && !t.Success; i++ {
		turboCheckout = t.turboCheckout(turboCart)
		t.CheckoutAttempts++
		t.tlog("Checkout[", turboCheckout.Method, "]", "Success:", turboCheckout.Success, "StatusCode:", turboCheckout.StatusCode)
		utils.Delay(ATTEMPT_DELAY)
	}
	if turboCheckout.Success {
		t.Success = true
	}

	// * Save latest csrf to db
	if turboCart.CSRF != "" {
		db.SaveCsrf(t.Account.SubscriptionID, turboCart)
	}
	return turboCheckout
}

func (t *AmazonTask) RemovePrimePopup() bool {
	defer func() {
		if r := recover(); r != nil {
			log.Println("Recovered prime popup Error:", r)
		}
	}()
	headers := [][]string{
		{"accept", "text/plain, */*; q=0.01"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"x-requested-with", "XMLHttpRequest"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-mode", "cors"},
		{"sec-fetch-dest", "empty"},
		{"referer", "https://amazon.com/gp/buy/primeinterstitial/handlers/display.html?hasWorkingJavascript=1"},
		{"x-amz-checkout-transition", "ajax"},
	}
	///gp/buy/prime/handler.html/ref=prime_pdp_ho_nt_sov?subscriptionplanID=0P88099014&redirectPath=%2Fgp%2Fprime%2Fpip%2Fproceed.html&ie=UTF8&action.checkoutInterstitialDecline=1&eventCode=115
	data := [][]string{
		{"isClientTimeBased", "1"},
		{"subscriptionplanID", "0P52309303"},
		{"redirectPath", "/gp/prime/pip/proceed.html"},
		{"ie", "UTF8"},
		{"action.checkoutInterstitialDecline", "1"},
		{"eventCode", "115"},
		{"hasWorkingJavascript", "1"},
		{"isAsync", "1"},
		{"handler", "/gp/buy/prime/handler.html"},
	}

	nreq := nhttp.NhttpReq{
		Url:        "/gp/buy/shared/handlers/async-continue.html/ref=prime_pdp_ho_nt_sov",
		Method:     "POST",
		Headers:    headers,
		Data:       data,
		DecodeBody: false,
	}
	resp, err := t.Client.DoReq(nreq)
	if err != nil {
		t.tlog("removePrimePopup", err)
		return false
	}
	return resp.Status == 200
}
func (t *AmazonTask) getCheckoutResult(resp nhttp.NhttpResp, method string, cartResult structs.CartResult, err error) structs.CheckoutResult {
	if err != nil {
		t.tlog("Checkout["+method+"] Error:", err)
		return structs.CheckoutResult{
			Success:    false,
			Error:      err,
			Method:     method,
			StatusCode: resp.Status,
		}
	}
	captcha := strings.Contains(resp.Body, "characters you see")
	coHeaderTurbo := strings.ToLower(resp.GetHeader("X-Amz-Turbo-Checkout-Page-Type"))
	location := strings.ToLower(resp.GetHeader("Location"))

	if cartResult.Saved {
		method += "-cartsave"
	}
	if strings.Contains(resp.Body, "thankyou") || strings.Contains(location, "thankyou") ||
		(strings.Contains(method, "turbo") && strings.Contains(coHeaderTurbo, "thankyou")) ||
		(strings.Contains(resp.Body, "deliveryestimates") && strings.Contains(resp.Body, "orderids") && strings.Contains(resp.Body, t.Sku)) {

		timex := time.Now().UnixMilli()
		hook := structs.Hook{
			ItemName: t.Item.Name,
			Sku:      t.Sku,
			Price:    cartResult.Price,
			Method:   method,
			Site:     "amazon",
			Time:     timex,
		}
		hookStr := ""
		json, err := json.Marshal(hook)
		if err == nil {
			hookStr = string(json)
		}
		return structs.CheckoutResult{
			Success:    true,
			Duplicate:  false,
			Captcha:    captcha,
			Sku:        t.Sku,
			Item:       t.Item,
			Price:      cartResult.Price,
			Method:     method,
			StatusCode: resp.Status,
			Timestamp:  timex,
			Hook:       hookStr,
		}
	}
	if strings.Contains(location, "duplicate-order") || strings.Contains(coHeaderTurbo, "duplicateorder") {
		return structs.CheckoutResult{Success: false, Duplicate: true, Captcha: captcha, Method: method, StatusCode: resp.Status}
	}
	return structs.CheckoutResult{Success: false, Duplicate: false, Method: method, Captcha: captcha, StatusCode: resp.Status}
}
func (task *AmazonTask) afterCheckout(cr structs.CheckoutResult) {

	// * Remove item // set success
	task.Success = true
	delete(task.Items, task.Sku)
	// task.update()
	db.RemoveItem(task.Account.SubscriptionID, task.Sku)

	// * Log success
	notifications.CloudLog(task.Account, structs.AccountLog{
		Type:    "log",
		Message: "Checkout Success! - Sku: " + task.Sku,
	})
	// * Send pub hook
	// notifications.PubCheckout(cr)

	// * Send priv hook
	notifications.Checkout(task.Account.Webhook, task.Account.Acc_Email, cr)

	// * Analytics
	db.SaveCheckoutAnal(cr, task.Account)
}
func (t *AmazonTask) clearCart() {
	// if utils.RandInt(1, 3) != 1 {
	// 	return // rate limit clearing cart to 20% chance
	// }
	if !t.isPS5Task() {
		t.ClearCart()
	}
}
func (t *AmazonTask) updateFinal() {
	if t.Temp {
		tmpName := "tmp-" + t.Sku + "-" + t.Account.SubscriptionID
		err := pudge.Delete(TASK_FILE, tmpName)
		if err != nil {
			log.Println("Error deleting temp task for:", t.Account.Acc_Email, "taskname:", tmpName, "err:", err.Error())
		}
		return
	}

	// * check if task has been deleted/removed while running
	tn := AmazonTask{}
	err := pudge.Get(TASK_FILE, t.Account.SubscriptionID, &tn)

	// * if we get an error, it's because the task has been deleted, so dont save it
	if err != nil {
		log.Println("ERROR: PANIC FAILED TO GET TASK", t.Account.Acc_Email, "err:", err.Error())
		return
	}

	// * make sure items are in sync
	_, existsTask := t.Items[t.Sku]
	_, existsSaved := tn.Items[t.Sku]

	if t.Success || (!existsTask && existsSaved) || (!existsSaved && existsTask) {
		delete(tn.Items, t.Sku)
	}

	testUrMom := &AmazonTask{
		Account:          tn.Account,
		Items:            tn.Items,
		Running:          false,
		Success:          false,
		Temp:             false,
		CartAttempts:     0,
		CheckoutAttempts: 0,
		Sku:              "",
		OfferId:          "",
		Item:             structs.NovaItem{},
		Client:           t.Client,
	}
	err = pudge.Delete(TASK_FILE, t.Account.SubscriptionID)
	if err != nil {
		log.Println("Error upddeleting task for:", t.Account.Acc_Email, "err:", err.Error())
	}
	err = pudge.Set(TASK_FILE, t.Account.SubscriptionID, testUrMom)
	if err != nil {
		log.Println("Error updating task for:", t.Account.Acc_Email, "err:", err.Error())
	}
}
func (t *AmazonTask) update() {
	//todo: substring this and remove dashes?
	key := t.Account.SubscriptionID
	if t.Temp {
		key = "tmp-" + t.Sku + "-" + key
	}
	if t.Sku == "" || t.Account.SubscriptionID == "" {
		log.Println("ERROR: Sku or SubscriptionID is empty", "sku:", t.Sku, "sub:", t.Account.SubscriptionID)
	}
	err := pudge.Set(TASK_FILE, key, t)
	if err != nil {
		log.Println("Error updating task for:", t.Account.Acc_Email, "err:", err.Error())
	}
}
func (t *AmazonTask) isPS5Task() bool {
	return strings.Contains(strings.ToLower(t.Item.Name), "ps5") || strings.ToLower(t.Item.Brand) == "playstation"
}
func (t *AmazonTask) roachSauce() {
	wg := new(sync.WaitGroup)
	var bbCheckout structs.CheckoutResult
	var turboCheckout structs.CheckoutResult

	wg.Add(2)

	// * turbo
	go func(tsk *AmazonTask) {
		defer func() {
			if r := recover(); r != nil {
				log.Println("Recovered turbo Error:", r)
			}
		}()
		defer wg.Done()
		turboCheckout = t.routineTurbo()
	}(t)
	utils.Delay(250)
	// *buybox
	go func(tsk *AmazonTask) {
		defer func() {
			if r := recover(); r != nil {
				log.Println("Recovered buybox Error:", r)
			}
		}()
		defer wg.Done()
		bbCheckout = t.routineBuybox()
	}(t)

	wg.Wait()

	if bbCheckout.Success {
		t.afterCheckout(bbCheckout)
	} else if turboCheckout.Success {
		t.afterCheckout(turboCheckout)
	}
}

type AmazonTask struct {
	Running          bool
	Temp             bool
	Success          bool
	CartAttempts     int
	CheckoutAttempts int
	IsPS5Task        bool
	Account          structs.AmazonProfile
	Items            map[string]string
	Sku              string
	OfferId          string
	Item             structs.NovaItem
	Client           *nhttp.NhttpClient
}
