package main

import (
	"encoding/json"
	"log"
	"math/rand"
	"nova-cloud/amazon"
	db "nova-cloud/database"
	"nova-cloud/encryption"
	"nova-cloud/nhttp"
	"nova-cloud/notifications"
	"nova-cloud/structs"
	"nova-cloud/utils"
	"strconv"
	"strings"

	"os"
	"time"

	ipc "github.com/Nova-Software-LLC/go-ipc"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"github.com/recoilme/pudge"
)

// * global variables
var AllItems = make(map[string]structs.NovaItem)

var ipcIO = ipc.New()

var ps5DropTime = time.Now()
var ps5Pinged = false
var proteusReady = false

// * Constants
const TASK_FILE = "./db/tasks"
const DEV_MODE = false                  //! REMEMBER TO DISABLE THIS
const DEV_ACC = "developer@example.com"

func main() {
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Error loading .env file")
	}

	rand.Seed(time.Now().UnixNano())
	log.Println("Starting Nova Amazon Cloud...")
	if !DEV_MODE {
		LOG_FILE := "cloud.log"
		logFile, err := os.OpenFile(LOG_FILE, os.O_APPEND|os.O_RDWR|os.O_CREATE, 0644)
		if err != nil {
			log.Panic(err)
		}
		defer logFile.Close()
		log.SetOutput(logFile)
		log.SetFlags(log.Ldate | log.Ltime | log.Lmicroseconds | log.Lshortfile)
	}
	db.DB = db.Connect()

	// Delete tasks on start to reset them
	pudge.DeleteFile(TASK_FILE)

	// * Clear for good measure
	db.ClearAllOldCarts()

	if !db.GetProducts(AllItems) {
		log.Panic("Failed to get products")
		return
	}

	utils.LoadUserAgents()
	utils.LoadProxies()

	instances := 9
	port := 8000
	size := utils.ProxyCount / instances
	pIndex, j := 0, 0
	for i := 0; i < instances; i++ {
		if i+1 == instances {
			size = utils.ProxyCount - j
		}
		j += size
		proxies := utils.Proxies[pIndex:j]
		pInstance := &nhttp.ProteusInstance{
			Index:   i,
			Proxies: proxies,
		}
		if i != 0 && i%3 == 0 {
			port++
		}
		if !pInstance.Init(DEV_MODE, port) {
			log.Panic("Failed to initialize proteus instance: ", i)
		}
		// log.Println("Initialized Proteus Instance: ", i, "Proxies:", len(proxies), "pIndex:", pIndex, "j:", j)
		nhttp.Instances = append(nhttp.Instances, pInstance)
		pIndex = j
	}

	proteusReady = true
	encryption.Init()

	// * Interval routines
	go intervalProcessing()
	go accountLog()

	// * Start server
	// go startServer()

	defer pudge.CloseAll()
	defer pudge.DeleteFile(TASK_FILE)

	go func() {
		utils.Delay(1000)
		// * Add accounts
		addAccounts()
	}()
	go func() {
		ipcIO.On("message", func(payload interface{}) {
			var message structs.Message
			text := payload.(string)
			if err := json.Unmarshal([]byte(text), &message); err != nil {
				log.Println(err)
				return
			}
			switch Msgtype := message.Type; Msgtype {
			case "add-sku":
				var novaItem structs.NovaItem
				text := payload.(string)
				if err := json.Unmarshal([]byte(text), &novaItem); err != nil {
					log.Println(err)
					return
				}
				if novaItem.Sku == "" {
					log.Println("No SKU provided", text, novaItem)
					return
				}
				if _, exists := AllItems[novaItem.Sku]; exists {
					log.Println("Updating Sku: " + novaItem.Sku)
				} else {
					log.Println("Adding Sku: " + novaItem.Sku)
				}
				AllItems[novaItem.Sku] = structs.NovaItem{
					Sku:     novaItem.Sku,
					OfferId: novaItem.OfferId,
					Img:     novaItem.Img,
					Name:    novaItem.Name,
				}
			case "ping":
				var pingMessage structs.PingMessage
				text := payload.(string)
				if err := json.Unmarshal([]byte(text), &pingMessage); err != nil {
					log.Println(err)
					return
				}
				go handleRestock(pingMessage.Sku, pingMessage.OfferId)
			case "remove-profile":
				acc := structs.ManageAcc{}
				text := payload.(string)
				if err := json.Unmarshal([]byte(text), &acc); err != nil {
					log.Println(err)
					return
				}
				if acc.Account != "" {
					go removeAccount(acc.Account)
				}
			case "add-account", "update-account":
				acc := structs.ManageAcc{}
				text := payload.(string)
				if err := json.Unmarshal([]byte(text), &acc); err != nil {
					log.Println(err)
					return
				}
				if acc.Account != "" {
					acc := db.GetAccount(acc.Account)
					go AddUpdateAccount(acc, false, false)
				}
			default:
				// log.Println("No IPC Type in use: " + message.Type)
			}
		})
		ipcIO.OnReceiveAndReply("yoo", func(reply string, payload interface{}) {
			ipcIO.Reply(reply, "Sup Node", nil)
		})
	}()

	ipcIO.Start()

}
func addAccounts() {

	if DEV_MODE {

		// for _, acc := range db.GetAccounts() {
		// 	if acc.Nova_Email == "developer@example.com" && strings.Contains(acc.Acc_Email, "sample") {
		// 		// if acc.Nova_Email == "example@example.com" {
		// 		log.Println(acc.Acc_Email)
		// 		AddUpdateAccount(acc, false, false)
		// 	}
		// }

		// acc := db.GetAccount("ACCOUNT_ID_REDACTED")
		acc := db.GetAccount("ACCOUNT_ID_REDACTED")
		// // // acc := db.GetAccount("ACCOUNT_ID_REDACTED")
		// // //acc := db.GetAccount("ACCOUNT_ID_REDACTED")
		AddUpdateAccount(acc, true, false)
		return
	}
	accs := db.GetAccounts()
	for _, acc := range accs {
		// if acc.Nova_Email == "example@example.com" {
		if acc.Acc_Email != "" {
			go AddUpdateAccount(acc, true, false)
		}
	}
}
func isPs5Sku(item structs.NovaItem) bool {
	return strings.Contains(strings.ToLower(item.Name), "ps5") || strings.ToLower(item.Brand) == "playstation"
}
func handleRestock(sku string, offerId string) {
	if !proteusReady {
		return
	}
	if _, exists := AllItems[sku]; !DEV_MODE && !exists {
		return
	}

	//! temp ps5 logic
	item := AllItems[sku]
	if !isPs5Sku(item) && ps5Pinged && time.Since(ps5DropTime).Minutes() <= 20 {
		log.Println("Skipping Other sku:", item.Sku, "while ps5 active")
		return
	}

	if !ps5Pinged && isPs5Sku(item) {
		ps5DropTime = time.Now()
		ps5Pinged = true
		log.Println("PS5 DROP STARTED")
	}
	//! temp ps5 logic

	log.Println("Handling restock for: " + sku)

	// * Loop accounts and notify
	tasks, err := pudge.Keys(TASK_FILE, amazon.AmazonTask{}, 0, 0, true)
	if err != nil {
		log.Println("handleRestock: Failed getting tasks", err)
		return
	}
	for _, key := range tasks {
		t, err := getTask(string(key))
		if err != nil {
			log.Println("handleRestock: Failed getting task", err)
			continue
		}
		if _, exists := t.Items[sku]; !exists && !DEV_MODE {
			continue
		}
		// Start dev tasks only if its my email
		if DEV_MODE && t.Account.Acc_Email != DEV_ACC {
			continue
		}

		// * Get existing temp tasks running this sku
		_, tmpErr := getTask("tmp-" + sku + "-" + t.Account.SubscriptionID)

		// * If primary task is already running, start a temp task that only uses the goated EP
		// dont start concurrent tasks if main task is ps5
		if t.Running && !t.IsPS5Task {
			if t.Sku != sku && tmpErr != nil {
				// go amazon.StartTempTask(&t, AllItems[sku], offerId)
				go func(a *amazon.AmazonTask, b string, c string) {
					co := amazon.StartTempTask(a, AllItems[b], c)
					if co.Success && co.Hook != "" {
						ipcIO.Send("hook", co.Hook)
					}
				}(t, sku, offerId)
			}
		} else {
			if tmpErr != nil {
				go func(a *amazon.AmazonTask, b string, c string) {
					co := a.StartTask(AllItems[b], c)
					if co.Success && co.Hook != "" {
						ipcIO.Send("hook", co.Hook)
					}
				}(t, sku, offerId)
				// go t.StartTask(AllItems[sku], offerId)
			}
		}
	}
}

// add the login to the acc in this method if we are not on startup
func AddUpdateAccount(acc structs.AmazonProfile, initial bool, repairing bool) {
	if acc.SubscriptionID == "" { //|| (DEV_MODE && acc.Acc_Email != DEV_ACC) {
		return
	}

	// * Login to account
	login := amazon.LoginResult{}
	if !initial { // bypass re-login on startup
		login = amazonLogin(acc)
		// log.Println("Login Finished")
		if !login.Success {
			log.Println("Failed to login to account:", acc.Acc_Email)
			return
		}
		// log.Println("Logged in to: " + acc.Acc_Email)
		// log.Println("Cookies:", login.Cookies)
	}

	//	! TEMPORARY
	// proxy := utils.GetProxy() //db.GetUnusedCloudIP()
	// clientId := nhttp.GetClientFromIP(proxy)
	client := &nhttp.NhttpClient{
		Jar: &nhttp.CookieJar{},
	}
	client.Jar.ImportCookies(acc.CookieString)
	// login := amazon.LoginResult{
	// 	Success:   true,
	// 	Status:    200,
	// 	Client:    client,
	// 	UserAgent: utils.RandUADesktop(),
	// 	Sid:       acc.Sid,
	// 	Cookies:   acc.CookieString,
	// }
	// ! TEMPORARY

	// * Check if task already exists
	task, err := getTask(acc.SubscriptionID)
	newTask := err != nil

	// * Test account
	if !initial { // bypass re-test on startup
		testSuccess, testResult := testAccountInitial(acc.SubscriptionID, login)
		if !testSuccess {
			removeAccount(acc.SubscriptionID)

			notifications.TestFailed(acc.Webhook, acc.Acc_Email, !newTask, testResult)
			notifications.CloudLog(acc, structs.AccountLog{
				Type:    "error",
				Message: "Account Test Failed: " + testResult.Message,
			})
			log.Println("Account Test Failure:", acc.Acc_Email, "Details:", testResult.Message)
			return
		}
	}
	// * Query account again to get new cookies/addressId
	acc = db.GetAccount(acc.SubscriptionID)

	// * Set items to watch
	items := make(map[string]string)
	for _, item := range acc.Items {
		items[item] = item
	}
	acc.Items = []string{} // stored on task not on acc, free up the memory
	logSuccessMsg := "Account Added"

	if err == nil {
		logSuccessMsg = "Account Updated"
		task.Account = acc
		task.Items = items
	} else {
		task = &amazon.AmazonTask{
			Running: false,
			Account: acc,
			Items:   items,
		}
		// if !login.Success {
		// task.Client = &nhttp.NhttpClient{
		// 	Jar: &nhttp.CookieJar{},
		// }
		// task.Client.Jar.ImportCookies(acc.CookieString)
		task.Client = login.Client
		// } else {
		// 	task.Client = login.Client
		// }
	}

	// * Save task
	saveErr := pudge.Set(TASK_FILE, acc.SubscriptionID, task)
	if saveErr != nil {
		log.Println("Failing saving task for:", acc.Acc_Email, "NewTask:", newTask, "err", saveErr)
		return
	}

	// * Log to ipc console
	ipcIO.Send("log", "Saved task for: "+task.Account.Acc_Email+" Existing Task: "+strconv.FormatBool(!newTask))
	// log.Println("log", "Saved task for: "+task.Account.Acc_Email+" Existing Task: "+strconv.FormatBool(!newTask))

	// * Add cloud dashboard log
	if !initial {
		notifications.CloudLog(acc, structs.AccountLog{
			Type:    "log",
			Message: logSuccessMsg,
		})
	}
	// * Send add/update success webhook
	if !repairing && !initial {
		notifications.AddUpdateSuccess(task.Account.Webhook, task.Account.Acc_Email, len(task.Items), !newTask)
	}

	//todo: move this elsewhere
	if DEV_MODE && acc.Acc_Email == DEV_ACC {
		AllItems["B07BDWD8B7"] = structs.NovaItem{
			Sku:     "B07BDWD8B7",
			Name:    "pens",
			Img:     "",
			OfferId: "LAQgGLntWjmSw00RQFoxmn1Hm8hqydm%2BbMrOohLnHqbgtMjbXoCtvThYhpnTGe8I5u16nSXNkRlps%2BtLYTxd%2F%2BOi6ZGc1hn7MyNplMq2DqRVOnZ6sO0oWWPeHNGPmJVMq89YvNTHSb7fuN8AsTsYVg%3D%3D",
		}
		AllItems["B071JM699B"] = structs.NovaItem{
			Sku:     "B071JM699B",
			Name:    "pencils",
			Img:     "",
			OfferId: "mCNlzKBobyJOTv5eG1czgDwxRMcXLxGX5%2Fsyud4%2FMpiyH%2Becjs0LRxMGt8wn38zMTDgDkNp5D3kZMSIkEjC%2FUWG4tYtMttbeqa9izHf6VV6%2BI6Qs9ELc0bhi56tQdp9oYXXFeeRcCJT%2F1L9eSMHzKA%3D%3D",
		}
		AllItems["B09DFCB66S"] = structs.NovaItem{
			Sku:     "B09DFCB66S",
			Name:    "PS5 TEST",
			Img:     "",
			OfferId: "crJ%2B3iWdSZbT2%2BqTLBJ1YPtuW9JQWJXQPW2ppBrPVkTYJO0EHkJmHwAYX6JArVQ06KhXQWhr%2FjMBeLqS%2BYcbNEfB07DWSCk2%2BJIX8m6%2F%2FwV0pNe1pv3nEVzcXr2Yhr0m1g6D%2BmBuKu5ecaWaxfp5cg%3D%3D",
		}
		AllItems["B09DFHJTF5"] = structs.NovaItem{
			Sku:     "B09DFHJTF5",
			Name:    "PS5 TEST 2",
			Img:     "",
			OfferId: "crJ%2B3iWdSZbT2%2BqTLBJ1YPtuW9JQWJXQPW2ppBrPVkTYJO0EHkJmHwAYX6JArVQ06KhXQWhr%2FjMBeLqS%2BYcbNEfB07DWSCk2%2BJIX8m6%2F%2FwV0pNe1pv3nEVzcXr2Yhr0m1g6D%2BmBuKu5ecaWaxfp5cg%3D%3D",
		}

		// go handleRestock("B071JM699B", AllItems["B071JM699B"].OfferId)
	}
}

func testAccountInitial(subId string, loginResult amazon.LoginResult) (bool, structs.TestResult) {
	// * Get up to date account (need to query again after logging in and setting new cookies)
	acc := db.GetAccount(subId)
	if acc.SubscriptionID == "" {
		return false, structs.TestResult{}
	}
	// * Test
	testResult := amazon.TestSession(loginResult, acc.AddressID, acc.CanTurbo)

	// * Mark account as tested, aka needsupdate="false"
	db.SetNeedsUpdate(subId, "false") //todo: this can maybe go inside below if, since we set to true if we remove the account from bot

	if testResult.Success {
		// *Update session
		db.UpdateCookies(subId, testResult.Cookies, testResult.Sid)
		// db.UpdateAddressId(subId, testResult.AddressId)
		return true, testResult
	}

	return false, testResult
}
func deleteTask(subId string) bool {
	task, err := getTask(subId)
	if err != nil {
		return false
	}
	err = pudge.Delete(TASK_FILE, task.Account.SubscriptionID)
	if err != nil {
		log.Println("Error removing task (2): ", task.Account.Acc_Email, "Error:", err)
		ipcIO.Send("log", "Failed removing task for: "+task.Account.Acc_Email+" err: "+err.Error())
		return false
	}
	ipcIO.Send("log", "Removed task for: "+task.Account.Acc_Email)
	return true
}
func removeAccount(subId string) bool {
	_, err := getTask(subId)
	if err != nil {
		return false
	}
	if !deleteTask(subId) {
		return false
	}
	db.SetAccInactive(subId)
	db.SetNeedsUpdate(subId, "true")
	return true
}
func accountSnapshot() (string, string, string, string, string) {
	c, r, i, tmp, tmpA := 0, 0, 0, 0, 0
	tasks, err := pudge.Keys(TASK_FILE, amazon.AmazonTask{}, 0, 0, true)
	if err != nil {
		return strconv.Itoa(c), strconv.Itoa(r), strconv.Itoa(i), strconv.Itoa(tmp), strconv.Itoa(tmpA)
	}
	for _, key := range tasks {
		t, err := getTask(string(key))
		if err != nil {
			continue
		}
		if t.Temp {
			tmp++
			if t.Running {
				tmpA++
			}
		} else {
			if t.Running {
				r++
			} else {
				i++
			}
			c++
		}
	}
	return strconv.Itoa(c), strconv.Itoa(r), strconv.Itoa(i), strconv.Itoa(tmp), strconv.Itoa(tmpA)
}
func accountLog() {
	for range time.Tick(time.Second * 15) {
		c, r, i, t, ta := accountSnapshot()
		ipcIO.Send("log", "["+time.Now().Format(time.RFC850)+"] - Accounts: "+c+" Running: "+r+" Idle: "+i+" Temp: "+t+" TempActive: "+ta)
	}
}
func intervalProcessing() {
	// * Run a routine every hour and apply certain actions
	for range time.Tick(time.Hour * 1) {

		// * Clear old saved carts - 1hr
		log.Println("Clearing old saved carts...")
		db.ClearAllOldCarts()

		tasks, err := pudge.Keys(TASK_FILE, amazon.AmazonTask{}, 0, 0, true)
		if err != nil {
			log.Println("intervalProcessing: Failed getting tasks", err)
			continue
		}

		var i = 0
		for _, key := range tasks {

			task, err := getTask(string(key))
			if err != nil {
				log.Println("intervalProcessing: failed getting task", err)
				continue
			}

			go func(t *amazon.AmazonTask) {
				// * Test Account / clear cart
				// if !t.Running {
				// 	testResult := t.TestAccount()
				// 	if !testResult.Success {
				// 		// removeAccount(t.Account.SubscriptionID)

				// 		// notifications.TestFailed(t.Account.Webhook, t.Account.Acc_Email, true, testResult)
				// 		// notifications.CloudLog(t.Account, structs.AccountLog{
				// 		// 	Type:    "error",
				// 		// 	Message: "Account Test Failed: " + testResult.Message,
				// 		// })
				// 		// log.Println("Account Test Failure:", t.Account.Acc_Email, "Details:", testResult.Message)
				// 		return
				// 	}
				// }
				// * Remove prime popups - 1hr
				t.RemovePrimePopup()
			}(task)

			if i >= 25 {
				log.Println("waiting...")
				utils.Delay(3000)
				i = 0
			} else {
				utils.Delay(200)
			}
			i++
		}
	}
}
func getTask(subId string) (*amazon.AmazonTask, error) {
	t := amazon.AmazonTask{}
	err := pudge.Get(TASK_FILE, subId, &t)
	if err != nil {
		return &amazon.AmazonTask{}, err
	}
	return &t, nil
}
func getTaskB(btask []byte) (amazon.AmazonTask, error) {
	t := amazon.AmazonTask{}
	err := pudge.Get(TASK_FILE, btask, &t)
	if err != nil {
		return amazon.AmazonTask{}, err
	}
	return t, nil
}
func startServer() {
	r := gin.Default()
	// r.POST("/updatecloudacc", apiUpdateAccount)
	r.POST("/repairaccount", apiRepairAccount)
	r.Run(":8090") // listen and serve on 0.0.0.0:8080 (for windows "localhost:8080")
}
func amazonLogin(acc structs.AmazonProfile) amazon.LoginResult {
	login := amazon.Login(acc)
	if !login.Success {
		notifications.LoginFailed(acc.Webhook, acc.Acc_Email, login.Error)

		notifications.CloudLog(acc, structs.AccountLog{
			Type:    "error",
			Message: "Account Login Failed: " + login.Error,
		})
		log.Println("Account Login Failure:", acc.Acc_Email, "Details:", login.Error)

		//remove task if any then set inactive
		removeAccount(acc.SubscriptionID)
		db.SetAccInactive(acc.SubscriptionID)
		db.SetNeedsUpdate(acc.SubscriptionID, "true")

		return login
	}

	db.UpdateCookies(acc.SubscriptionID, login.Cookies, login.Sid)
	db.UpdateAddressIdAndTurbo(acc.SubscriptionID, login.AddressId, login.CanTurbo)
	return login
}

// * Gets called from the session manager when there is an issue detected with an account
// Attempts to login, tests the account, and then adds/updates it to the bot
func apiRepairAccount(c *gin.Context) {
	subId, _ := c.GetPostForm("subId")
	if subId == "" {
		c.JSON(400, gin.H{
			"success": false,
		})
		return
	}
	acc := db.GetAccount(subId)
	AddUpdateAccount(acc, false, true)

	c.JSON(200, gin.H{
		"success": true,
	})
}

//This will be used in future, to take place of add-account,update-account from messenger
// func apiUpdateAccount(c *gin.Context) {
// 	subId, _ := c.GetPostForm("subId")
// 	if subId == "" {
// 		c.JSON(400, gin.H{
// 			"success": false,
// 		})
// 		return
// 	}
// 	AddUpdateAccount(subId, true)
// 	c.JSON(200, gin.H{
// 		"success": true,
// 	})
// }
