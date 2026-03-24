package ace

import (
	"log"
	aycd "nova-task-engine/autosolve"
	ipcIO "nova-task-engine/ipc"
	"nova-task-engine/utils"
	"strconv"
	"strings"
	"time"

	"github.com/recoilme/pudge"
)

const RESTOCKS_FILE = "./db/restocks"
const CAPTCHA_FILE = "./db/captcha"

// get from https://www.unixtimestamp.com/
// Drop time for 8/10/2022 pls verify - 1660145400 - looks right *hirshey
var DropTime = utils.AceDropUnix()
var GuessedPid = 0
var MaxLessDesirables = 4
var LessDesirables = []int64{}
var GoodPids = []int64{}

// var DropTime = 1666191167
var MonitorTime = DropTime - 15
var BackupTokenGenTime = DropTime - 40

func (t *AceTask) StartTask() {
	// Change before every drop
	t.OldPid = 9357
	t.LastPid = 9379
	t.Mode = "serverside"
	t.UseBackup = false
	t.End = false
	t.PidOOS = false
	StartTaskTime := DropTime - 220 // plenty of time for browsers to get ready
	AutosolveTime := DropTime - 160 // 1 min and 40 seconds before drop, means 2nd solve should happen 1 min before drop
	log.Println(t.Id, " Starting with Mode: ", t.Mode)
	// This defer function runs before the task returns
	defer func() {
		// Wait for restocks
		if t.Status != "Success" {
			if t.End == true {
				log.Println(t.Id, " Task Ended")
				return
			}
			log.Println(t.Id, " Task Failed, waiting for restocks")
			ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Restock Mode`})
			t.ClearCart()
			r := ScottyMonitorResult{}
			for t.Status != "Success" {
				// if hcap code expiring in 20 seconds, get new one, will automatically get a new one if the task just failed
				cap := SavedCaptcha{}
				pudge.Get(CAPTCHA_FILE, (t.Id + "main"), &cap)
				if (time.Now().UTC().UnixNano()/1e9)-cap.Time > 100 || cap.Token == "" {
					HcapToken := aycd.Service.HcapInvisibleSolve("https://www.scottycameron.com/store/checkout/index/#!", "b1e71288-2cd3-4bc9-b512-47116a3397ab", t.Id, t.Billing_Profile.Proxy, t.Billing_Profile.User_Agent.String)
					HcapTime := time.Now().UTC().UnixNano() / 1e9
					cap := SavedCaptcha{Token: HcapToken, Time: HcapTime}
					pudge.Set(CAPTCHA_FILE, (t.Id + "main"), cap)
				}
				// check for new items
				pudge.Get(RESTOCKS_FILE, "recent", &r)
				if r.Items != nil {

					t.FoundItems = true
					log.Println(t.Id, " RESTOCK PING! ", r.Items)
					// Pick a qualified item to checkout
					itemsToCheckout := r.Items
					ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Attempting ATC`})
					coSuccess := t.ServerSideCheckout(itemsToCheckout, true)
					if coSuccess {
						log.Println(t.Id, "HOLY TITS YOU GOT A PUTTER")
						t.Status = "Success"
						ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Checkout Success R`})
						utils.Checkout(t.PidChosen, t.Billing_Profile.Email, time.Now().Format("2006-01-02 15:04:05"), "Restock", t.Hook)
						return
					} else {
						ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Restock Mode F`})
						log.Println(t.Id, "Failed restock, back to waiting")
						t.ClearCart()
						pudge.Set(RESTOCKS_FILE, "recent", nil)
					}
				}

				utils.Delay(100)
			}
		} else {

		}
	}()

	// Check for backup cards
	if t.Billing_Profile.Card_Number_Backup != "" && t.Billing_Profile.Card_Exp_MM_Backup != "" && t.Billing_Profile.Card_Exp_YY_Backup != "" && t.Billing_Profile.Card_Security_Backup != "" {
		log.Println(t.Id, " Has backup card: ", t.Mode)
		t.HasBackup = true
	} else {
		log.Println(t.Id, " No backup card: ", t.Mode)
		t.HasBackup = false
	}

	for {
		//log.Println(t.Id, " Task Sleeping")
		// check current time
		dateNow := int(time.Now().UTC().UnixNano() / 1e9)
		// check for new items

		if dateNow > StartTaskTime {
			log.Println(t.Id, " Task Starting", dateNow)
			break
		}
		log.Println(t.Id, " Task Sleeping for ", StartTaskTime-dateNow, " seconds")
		// convert int64 to string

		ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: (`Sleeping: ` + strconv.Itoa(StartTaskTime-dateNow) + `s`)})

		utils.Delay(2000)
	}

	attempts := 0
	// Init Browser and get cap token from checkout page
	// for 3 attempts try to get token

	for attempts < 3 {
		success, err := t.ClearCart()
		if err != nil {
			log.Println(t.Id, " Error clearing cart:", err)
			if attempts == 3 {
				ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Failed init Cart`})
				log.Println(t.Id, " Failed to init account cart clear")
				t.End = true
				return
			}
		}
		if success {
			log.Println(t.Id, " Cart Cleared")
			break
		} else {
			log.Println(t.Id, " Did not clear cart", err)
		}
		attempts++
	}

	attempts = 0
	// Init Browser and get cap token from checkout page
	// for 3 attempts try to get token
	for attempts < 5 {
		// get old putters
		ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Getting Old Items`})
		PutterPage := t.ReqPutterPage(true)
		if PutterPage.Success {
			log.Println(t.Id, " Got Putters", PutterPage.Items)
			// get putters
			log.Println(t.Id, " Initiating Account, Attempt: ", attempts)
			// browser checkout init with old putters
			ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Preparing Session`})
			for attempts < 5 {
				log.Println(t.Id, " Attempting Pre-Cart ATC, Attempt: ", attempts)

				// Atc fast test item
				// get random item from list
				item := PutterPage.Items[utils.RandInt(0, len(PutterPage.Items)-1)]
				log.Println(t.Id, " Atc fast test item: ", item.Name, " sku: ", item.Sku, " Pid: ", item.ProductId)
				fastAtcResult := t.FastAtc(item)
				if fastAtcResult.Error != nil {
					log.Println(t.Id, " Could not initiate with fast atc: ", fastAtcResult.Error)
				}
				if !fastAtcResult.Success {
					log.Println(t.Id, " Fast ATC failed to Pre-Cart : ", fastAtcResult.Error)
				} else {
					log.Println(t.Id, " Fast ATC Pre-Cart SUCCESS!")
					t.Carted = true
					break
				}
				attempts++
			}

			checkoutPage := t.GetCheckoutPage(true)
			if checkoutPage.Success {
				Preload := t.GetShippingAndTax()
				if Preload.Success {
					log.Println(t.Id, " Got Preload")
					break
				} else {
					log.Println(t.Id, " Failed Preload")
					ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Failed Preload`})
				}
			} else {
				log.Println(t.Id, " Could not get putters")
				// couldnt get putters status update
				ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Failed init`})
			}
			attempts++
		}
		attempts++
		if attempts == 4 {
			ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Failed init`})
			log.Println(t.Id, " Failed to init account")
			t.End = true
			return
		}
	}

	// clear cart after getting token
	attempts = 0
	for attempts < 3 {
		ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: "Clearing Cart"})
		success, err := t.ClearCart()
		if err != nil {
			log.Println(t.Id, " Error clearing cart:", err)
		}
		if success {
			log.Println(t.Id, " Cart Cleared")
			break
		} else {
			log.Println(t.Id, " Did not clear cart", err)
		}
		attempts++

	}
	ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Sleeping`})
	log.Println(t.Id, "Waiting", AutosolveTime, "ms to start Autosolve")
	// wait until autosolve time
	utils.Delay((AutosolveTime - int(time.Now().UTC().UnixNano()/1e9)) * 1000)

	log.Println(t.Id, "Using autosolve to get hcap token")
	// test return REMOVE!

	ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Autosolving`})
	HcapToken := aycd.Service.HcapInvisibleSolve("https://www.scottycameron.com/store/checkout/index/#!", "b1e71288-2cd3-4bc9-b512-47116a3397ab", t.Id, t.Billing_Profile.Proxy, t.Billing_Profile.User_Agent.String)
	HcapTime := time.Now().UTC().UnixNano() / 1e9
	cap := SavedCaptcha{Token: HcapToken, Time: HcapTime}
	pudge.Set(CAPTCHA_FILE, (t.Id + "main"), cap)

	// if we have a token, start the task
	if HcapToken != "" {
		ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `TASK READY!`})
		if t.Mode == "serverside" {
			log.Println(t.Id, " TASK READY! Waiting for Serverside Ping")
		} else {
			log.Println(t.Id, " TASK READY! Waiting until 11:29:50 EST to Spam ATC")
		}
	} else {
		ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `READY! NO TOKEN`})
	}

	// Go monitor gallery page
	go t.MonitorGalleryPage()
	// Go Guess ATC pids
	go t.GuessATCPid()
	// Go Gen backup Tokens
	go t.GenBackupTokens()

	r := ScottyMonitorResult{}
	for {
		cap := SavedCaptcha{}
		pudge.Get(CAPTCHA_FILE, (t.Id + "main"), &cap)
		// if hcap code expiring in 10 seconds, get new one
		if (time.Now().UTC().UnixNano()/1e9)-cap.Time > 100 {

			HcapToken := aycd.Service.HcapInvisibleSolve("https://www.scottycameron.com/store/checkout/index/#!", "b1e71288-2cd3-4bc9-b512-47116a3397ab", t.Id, t.Billing_Profile.Proxy, t.Billing_Profile.User_Agent.String)
			HcapTime := time.Now().UTC().UnixNano() / 1e9
			cap := SavedCaptcha{Token: HcapToken, Time: HcapTime}
			pudge.Set(CAPTCHA_FILE, (t.Id + "main"), cap)
		}
		// check current time
		// check for new items
		pudge.Get(RESTOCKS_FILE, "initial", &r)
		if t.Carted {
			log.Println(t.Id, " Ignoring Main Loop since PID was guessed")
			break
		} else if r.Items != nil {
			t.FoundItems = true
			log.Println(t.Id, " SERVERSIDE PING LET'S GO BITCHES! ", r.Items)
			// Pick a qualified item to checkout
			itemsToCheckout := make([]ScottyItem, 0)
			for _, item := range r.Items {
				// checks price and lowercase keyword name match
				if item.Price >= utils.ParseNum(t.Min_Ace_Price) && (strings.Contains(strings.ToLower(item.Name), strings.ToLower(t.Keywords)) || t.Keywords == "ANY") {
					itemsToCheckout = append(itemsToCheckout, item)
				} else {
					log.Println(t.Id, "Skipping Unqualified Item: ", item)
				}
			}
			if len(itemsToCheckout) == 0 {
				ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Ended No Items`})
				log.Println(t.Id, "ENDING TASK: No Qualified Items to checkout")

				return
			}
			ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Attempting ATC`})
			coSuccess := t.ServerSideCheckout(itemsToCheckout, false)
			if coSuccess {
				log.Println(t.Id, "HOLY TITS YOU GOT A PUTTER")
				t.Status = "Success"
				ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Checkout Success`})
				return
			} else {
				ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Sucks 2 Suck`})
				log.Println(t.Id, "ENDING TASK: Checkout Failed, press 1 for the suicide hotline")
				return
			}
		}

		utils.Delay(100)
	}
	// Get cart result and checkout, make sure price once again matches requirments

}
func (t *AceTask) ServerSideCheckout(items []ScottyItem, restock bool) bool {
	if !t.Carted {
		// pick random item to use
		attempts := 0
		carted := false
		// Loop attempt ATC with fast EP
		for attempts < 5 {
			item := items[utils.RandInt(0, len(items)-1)]
			log.Println(t.Id, " FAST ATC, Attempt: ", attempts)
			log.Println(t.Id, " Atc fast test item: ", item.Name, " sku: ", item.Sku, " Pid: ", item.ProductId)
			// convert string to int

			t.PidChosen, _ = strconv.ParseInt(item.ProductId, 10, 64)
			fastAtcResult := t.FastAtc(item)
			if fastAtcResult.Error != nil {
				log.Println(t.Id, " Could not initiate with fast atc: ", fastAtcResult.Error)
			}
			if !fastAtcResult.Success {
				log.Println(t.Id, " Fast ATC failed to Cart : ", fastAtcResult.Error)
			} else {
				log.Println(t.Id, " Fast ATC SUCCESS!")
				carted = true
				break
			}
			attempts++
		}
		if !carted {
			log.Println(t.Id, "ENDING TASK: Could not cart item")
			return false
		}
	}
	log.Println(t.Id, " REQUEST CHECKOUT STARTED")
	success, err := t.RequestCheckout(restock)
	if err != nil {
		log.Println(t.Id, " Error checking out: ", err)
		return false
	}
	if success {
		t.Status = "Success"
		log.Println(t.Id, " Through Wizardry you've requested a checkout!")
		return true
	} else {
		return false
	}

}

func (t *AceTask) GuessATCPid() {
	utils.Delay((MonitorTime - int(time.Now().UTC().UnixNano()/1e9)) * 1000)
	// Use most recent pid and increment further
	// pick tandom number 1-10
	t.Carted = false
	ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Started Monitoring `})
	// while not carted and it hasn't been 30 seconds into the drop
	for !t.Carted && (time.Now().UTC().UnixNano()/1e9*1000)-int64(DropTime) > 30 && !t.FoundItems {
		pid := 0
		attempts := 0 // Using attempts only to prevent a possible edge case where a qualified pid is not found and thread locks
		// Loop this here to prevent guessing less desirable pids
		for utils.ContainsInt(LessDesirables, int64(pid)) && attempts < 50 && pid == 0 {
			if GuessedPid == 0 {
				pid = int(t.LastPid) + utils.RandInt(1, 30)
			} else {
				pid = int(GuessedPid) + utils.RandInt(1, 8)
			}
			attempts++
		}
		if pid == 0 {
			if GuessedPid == 0 {
				pid = int(t.LastPid) + utils.RandInt(1, 30)
			} else {
				pid = int(GuessedPid) + utils.RandInt(1, 8)
			}
		}

		log.Println(t.Id, " Insane ATC, guessing pid: ", pid)
		// convert into string
		pidStr := strconv.Itoa(pid)
		log.Println(t.Id, "Guessed PID: ", pidStr)
		t.PidChosen = int64(pid)
		t.Carted = t.NormalAtc(pidStr)
		if !t.Carted {
			log.Println(t.Id, "You're not insane enough, guess again little boi")
		} else {
			if !t.FoundItems {
				// if pid found subract 4 then we'll guess the next 8 pids
				if GuessedPid == 0 {
					GuessedPid = pid - 4
				}
				log.Println(t.Id, " Attempting Request Checkout After guessing Pid", pidStr)

				// take cookies from this ATC and use them in request checkout
				t.Client.Jar = t.Client2.Jar
				success, err := t.RequestCheckout(false)
				if err != nil {
					log.Println(t.Id, " Error checking out: ", err)
					return
				}
				if success {
					t.Status = "Success"
					log.Println(t.Id, " Through Wizardry you've requested a checkout!")
				} else {
					return
				}
			} else {
				log.Println(t.Id, " Found Items, ending PID guesser")
				break
			}
		}
		utils.Delay(100)
	}
	log.Println(t.Id, " Broke GuessPid Loop", t.Carted)
}
func (t *AceTask) MonitorGalleryPage() {
	utils.Delay((MonitorTime - int(time.Now().UTC().UnixNano()/1e9)) * 1000)
	// Wait an extra 5 seconds as this isn't very important
	utils.Delay(5000)
	// while not carted and it hasn't been 30 seconds into the drop
	for !t.Carted && (time.Now().UTC().UnixNano()/1e9*1000)-int64(DropTime) > 30 && !t.FoundItems {
		log.Println(t.Id, " Getting Gallery Page")
		result := t.ReqPutterPage(false)
		if result.Success {
			// for each result item
			oldFound := false
			for _, item := range result.Items {
				// if item is not in carted items
				if int64(utils.ParseNum(item.ProductId)) == t.OldPid {
					log.Println(t.Id, " Found old pid: ", item.ProductId)
					oldFound = true
					break
				}
			}
			if !oldFound {
				ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `FOUND ITEMS!`})
				// add restock to pudge
				pudge.Set(RESTOCKS_FILE, "initial", result)
				break
			}
		} else {
			ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `No New Items`})
			log.Println(t.Id, "Could not get new gallery page")
		}
		utils.Delay(4000)
	}
	log.Println(t.Id, " Broke Monitor Gallery Loop", t.Carted)

}
func (t *AceTask) GenBackupTokens() {
	utils.Delay((BackupTokenGenTime - int(time.Now().UTC().UnixNano()/1e9)) * 1000)

	HcapToken := aycd.Service.HcapInvisibleSolve("https://www.scottycameron.com/store/checkout/index/#!", "b1e71288-2cd3-4bc9-b512-47116a3397ab", t.Id, t.Billing_Profile.Proxy, t.Billing_Profile.User_Agent.String)
	HcapTime := time.Now().UTC().UnixNano() / 1e9
	cap := SavedCaptcha{Token: HcapToken, Time: HcapTime}
	pudge.Set(CAPTCHA_FILE, (t.Id + "backup"), cap)

}

func (t *AceTask) ClearCart() (bool, error) {
	cart := t.GetCart()
	if cart.Success {
		log.Println(t.Id, " Got Cart")
		t.RemoveFullCart(cart.Token)
		return true, nil
	} else {
		return false, nil
	}
}
func (t *AceTask) RequestCheckout(restock bool) (bool, error) {
	// get checkout and place order
	checkoutPage := t.GetCheckoutPage(false)
	if checkoutPage.Success {
		log.Println(t.Id, " Found Profitable item on first try!")
	} else {
		// Clear cart and get new item
		t.ClearCart()
		// Check for serverside items first
		r := ScottyMonitorResult{}
		pudge.Get(RESTOCKS_FILE, "initial", &r)
		if r.Items != nil {
			t.FoundItems = true
			log.Println(t.Id, " Using servside ping for new item ", r.Items)
			// Pick a qualified item to checkout
			itemsToCheckout := make([]ScottyItem, 0)
			for _, item := range r.Items {
				// checks price and lowercase keyword name match
				if item.Price >= utils.ParseNum(t.Min_Ace_Price) && (strings.Contains(strings.ToLower(item.Name), strings.ToLower(t.Keywords)) || t.Keywords == "ANY") {
					itemsToCheckout = append(itemsToCheckout, item)
				} else {
					log.Println(t.Id, "Skipping Unqualified Item: ", item)
				}
			}
			if len(itemsToCheckout) == 0 {
				log.Println(t.Id, "ENDING TASK: No Qualified Items to checkout")

				return false, nil
			}
			item := itemsToCheckout[utils.RandInt(0, len(itemsToCheckout)-1)]
			log.Println(t.Id, " Atc fast test item: ", item.Name, " sku: ", item.Sku, " Pid: ", item.ProductId)
			// convert string to int

			t.PidChosen, _ = strconv.ParseInt(item.ProductId, 10, 64)
			fastAtcResult := t.FastAtc(item)
			if !fastAtcResult.Success {
				log.Println(t.Id, " Fast Atc Failed: ", fastAtcResult.Error)
				return false, nil
			}
			checkoutPage := t.GetCheckoutPage(false)
			if !checkoutPage.Success {
				log.Println(t.Id, " Failed Checkout page twice, ending task")
				return false, nil
			}
		} else if len(GoodPids) >= 1 {
			// Choose already guessed PID if we've found some

			if len(GoodPids) == 1 { // Need to do this as putting 0 into the randomizer will cause panic
				t.PidChosen = GoodPids[0]
			} else {
				t.PidChosen = GoodPids[utils.RandInt(0, len(GoodPids)-1)]
			}
			pidStr := strconv.Itoa(int(t.PidChosen))

			CartSuccess := t.NormalAtc(pidStr)
			if !CartSuccess {
				log.Println(t.Id, " Normal Atc Failed")
				return false, nil
			}
			checkoutPage := t.GetCheckoutPage(false)
			if !checkoutPage.Success {
				log.Println(t.Id, " Failed Checkout page twice, ending task")
				return false, nil
			}
		} else {
			log.Println(t.Id, "Ending Task since couldn't find a profitable item")
			return false, nil
		}

	}
	// Got past checkout page, let's place order
	attempts := 0
	// Loop checkout until success or too many tries
	cap := SavedCaptcha{}
	pudge.Get(CAPTCHA_FILE, (t.Id + "main"), &cap)
	if cap.Token == "" || (time.Now().UTC().UnixNano()/1e9)-cap.Time > 110 {
		HcapToken := aycd.Service.HcapInvisibleSolve("https://www.scottycameron.com/store/checkout/index/#!", "b1e71288-2cd3-4bc9-b512-47116a3397ab", t.Id, t.Billing_Profile.Proxy, t.Billing_Profile.User_Agent.String)
		HcapTime := time.Now().UTC().UnixNano() / 1e9
		cap := SavedCaptcha{Token: HcapToken, Time: HcapTime}
		pudge.Set(CAPTCHA_FILE, (t.Id + "main"), cap)
	}
	for attempts < 2 {
		payNow := t.PayNow()
		// Remove before going live~
		//return false, nil
		if payNow.Success {
			ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Placing Order`})
			submitOrder := t.SubmitOrder(attempts)
			// resets hcap token
			cap := SavedCaptcha{Token: "", Time: 0}
			pudge.Set(CAPTCHA_FILE, (t.Id + "main"), cap)
			if submitOrder.Success {
				t.Status = "Success"
				ipcIO.IpcIO.Send("task-update", &TaskUpdate{Id: t.Id, Status: `Checkout Success`})
				// Send discord webhook
				utils.Checkout(t.PidChosen, t.Billing_Profile.Email, time.Now().Format("2006-01-02 15:04:05"), "Initial", t.Hook)
				return true, nil
			} else {
				if t.PidOOS {
					log.Println(t.Id, "Not doing additional place order attempts since item is OOS")
					return false, nil
				}
				if t.HasBackup {
					t.UseBackup = true
				}
			}
		}
		if restock {
			// break out of loop because we it's probably OOS
			break
		}
		attempts++
	}
	return false, nil
}
