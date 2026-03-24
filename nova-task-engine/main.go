package main

import (
	"encoding/json"
	"log"
	"math/rand"
	"nova-task-engine/ace"
	aycd "nova-task-engine/autosolve"
	ipcIO "nova-task-engine/ipc"
	"nova-task-engine/nhttp"
	"nova-task-engine/shopify"
	"nova-task-engine/structs"
	"nova-task-engine/utils"
	"os"
	"time"

	"github.com/joho/godotenv"
	"github.com/recoilme/pudge"
)

// * global variables
var AllItems = make(map[string]structs.NovaItem)

var proteusReady = false

// * Constants
const TASK_FILE = "./db/tasks"
const SESSIONS_FILE = "./db/sessions"
const RESTOCKS_FILE = "./db/restocks"
const CAPTCHA_FILE = "./db/captcha"
const DEV_MODE = false

func main() {
	err := godotenv.Load()
	if err != nil {
		log.Fatal("Error loading .env file")
	}

	rand.Seed(time.Now().UnixNano())
	log.Println("Starting Nova Task Engine...")
	if !DEV_MODE {
		LOG_FILE := "engine.log"
		logFile, err := os.OpenFile(LOG_FILE, os.O_APPEND|os.O_RDWR|os.O_CREATE, 0644)
		if err != nil {
			log.Panic(err)
		}
		defer logFile.Close()
		log.SetOutput(logFile)
		log.SetFlags(log.Ldate | log.Ltime | log.Lmicroseconds | log.Lshortfile)
	}
	// Delete tasks on start to reset them
	pudge.DeleteFile(TASK_FILE)
	pudge.DeleteFile(SESSIONS_FILE)
	pudge.DeleteFile(RESTOCKS_FILE)
	pudge.DeleteFile(CAPTCHA_FILE)
	// * Clear for good measure

	utils.LoadUserAgents()

	instances := 5
	port := 8000
	for i := 0; i < instances; i++ {
		pInstance := &nhttp.ProteusInstance{
			Index: i,
		}

		if !pInstance.Init(DEV_MODE, port) {
			log.Panic("Failed to initialize proteus instance: ", i)
		} else {
			log.Println("Initialized proteus instance: ", port)
		}
		port++
		// log.Println("Initialized Proteus Instance: ", i, "Proxies:", len(proxies), "pIndex:", pIndex, "j:", j)
		nhttp.Instances = append(nhttp.Instances, pInstance)
	}

	proteusReady = true
	// start autosolve
	log.Println("Starting Autosolve...")
	aycd.Init()
	defer pudge.CloseAll()
	defer pudge.DeleteFile(TASK_FILE)
	defer pudge.DeleteFile(SESSIONS_FILE)
	defer pudge.DeleteFile(RESTOCKS_FILE)
	defer pudge.DeleteFile(CAPTCHA_FILE)
	go func() {
		ipcIO.IpcIO.On("message", func(payload interface{}) {
			var message structs.Message
			text := payload.(string)
			//log.Println("Got String", text)
			if err := json.Unmarshal([]byte(text), &message); err != nil {
				log.Println(err)
				return
			}
			//log.Println("Got message: ", message.Type)
			switch Msgtype := message.Type; Msgtype {
			case "ping":
				log.Println("Got Normal Ping")
				var pingMessage structs.PingMessage
				text := payload.(string)
				if err := json.Unmarshal([]byte(text), &pingMessage); err != nil {
					log.Println(err)
					return
				}
				//go handleRestock(pingMessage.Sku, pingMessage.OfferId)
			case "scotty-restock-initial":
				log.Println("Got Scotty Ping")
				var scottyPing ace.ScottyMonitorResult
				text := payload.(string)
				log.Println("Got Scotty Initial Ping: ", text)
				if err := json.Unmarshal([]byte(text), &scottyPing); err != nil {
					log.Println(err)
					return
				}
				pudge.Set(RESTOCKS_FILE, "initial", scottyPing)
			case "scotty-restock":
				log.Println("Got Scotty Ping")
				var scottyPing ace.ScottyMonitorResult
				text := payload.(string)
				log.Println("Got Scotty Ping: ", text)
				if err := json.Unmarshal([]byte(text), &scottyPing); err != nil {
					log.Println(err)
					return
				}
				pudge.Set(RESTOCKS_FILE, "recent", scottyPing)
				utils.Delay(10000)
				pudge.Set(RESTOCKS_FILE, "recent", nil)
			case "stop-task":

				task := structs.Task{}
				text := payload.(string)
				if err := json.Unmarshal([]byte(text), &task); err != nil {
					log.Println(err)
					return
				}
				log.Println("Got Stop task: ", task.Id)

			case "add-task":
				taskMsg := structs.TaskMsg{}
				text := payload.(string)
				if err := json.Unmarshal([]byte(text), &taskMsg); err != nil {
					log.Println(err)
					return
				}
				task := taskMsg.Task
				site := task.Site
				log.Println("Got task: ", task.Id, "for site: ", site)
				go AddTask(text, site)
			default:
				// log.Println("No IPC Type in use: " + message.Type)
			}
		})
		ipcIO.IpcIO.OnReceiveAndReply("yoo", func(reply string, payload interface{}) {
			ipcIO.IpcIO.Reply(reply, "Sup Node", nil)
		})
	}()

	ipcIO.IpcIO.Start()
}

var LastInstance = 0

func getClient(Id string, proxies []string) int {
	i := *nhttp.Instances[LastInstance]
	instance := LastInstance
	if LastInstance == len(nhttp.Instances)-1 {
		LastInstance = 0
	} else {
		LastInstance++
	}
	err := i.NewClient(Id, proxies[0])
	if err != nil {
		log.Println("Error creating client: ", err)
	}
	return instance
}
func newClient(Id string, proxy string) int {
	i := *nhttp.Instances[LastInstance]
	instance := LastInstance
	if LastInstance == len(nhttp.Instances)-1 {
		LastInstance = 0
	} else {
		LastInstance++
	}
	log.Println("Handling Proxy: ", proxy)
	if proxy != "" && proxy != "Local IP" {
		err := i.NewClient(Id, utils.FormatProxy(proxy))
		//err := i.NewClient(Id, (`http://localhost:8010`))
		if err != nil {
			log.Println("Error creating client: ", err)
		}
	} else {
		err := i.NewClient(Id, proxy)
		//err := i.NewClient(Id, (`http://localhost:8010`))
		if err != nil {
			log.Println("Error creating client: ", err)
		}
	}
	return instance
}

// func handleRestock(sku string, offerId string) {
// 	if !proteusReady {
// 		return
// 	}

// 	log.Println("Handling restock for: " + sku)

// 	// * Loop accounts and notify
// 	tasks, err := pudge.Keys(TASK_FILE, structs.Task{}, 0, 0, true)
// 	if err != nil {
// 		log.Println("handleRestock: Failed getting tasks", err)
// 		return
// 	}
// 	for _, key := range tasks {
// 		t, err := getTask(string(key))
// 		if err != nil {
// 			log.Println("handleRestock: Failed getting task", err)
// 			continue
// 		}
// 		if _, exists := t.Items[sku]; !exists && !DEV_MODE {
// 			continue
// 		}
// 		// Start dev tasks only if its my email
// 		if DEV_MODE && t.Account.Acc_Email {
// 			continue
// 		}

// 		// * If primary task is already running, start a temp task that only uses the goated EP
// 		// dont start concurrent tasks if main task is ps5
// 		if !t.Running && !t.IsPS5Task {
// 			go func(a *structs.Task, b string, c string) {
// 				co := a.StartTask(AllItems[b], c)
// 				if co.Success && co.Hook != "" {
// 					ipcIO.Send("hook", co.Hook)
// 				}
// 			}(t, sku, offerId)

// 		}
// 	}
// }

// adds task based on site
func AddTask(text string, site string) {
	Id := ""
	switch site {
	case "shopify":

		shopifyTask := shopify.ShopifyTask{}
		if err := json.Unmarshal([]byte(text), &shopifyTask); err != nil {
			log.Println(err)
			return
		}
		Id = shopifyTask.Id
		instance := getClient(Id, shopifyTask.Proxies)
		log.Println("Adding Shopify Task: ", Id, "Instance: ", instance)
		shopifyTask.Client = &nhttp.NhttpClient{
			Id:        Id,
			PInstance: instance,
			Jar:       &nhttp.CookieJar{},
		}
		log.Println("Initiating Session for:", Id)
		shopifyTask.InitTask()

		saveErr := pudge.Set(TASK_FILE, Id, shopifyTask)
		if saveErr != nil {
			log.Println("Failing saving task for:", Id, "err", saveErr)
			return
		} else {
			log.Println("Saved task for:", Id)
			log.Println("Task:", shopifyTask)
		}
		// test task just for now
	case "ace":
		log.Println("managing Ace task:", text)
		taskAceMsg := ace.TaskAceMsg{}
		if err := json.Unmarshal([]byte(text), &taskAceMsg); err != nil {
			log.Println(err)
			return
		}
		aceTask := taskAceMsg.Task

		Id = aceTask.Id
		log.Println("Initiating Session for Client 1:", Id)
		instance := newClient(Id, aceTask.Billing_Profile.Proxy)
		aceTask.Client = &nhttp.NhttpClient{
			Id:        Id,
			PInstance: instance,
			Jar:       &nhttp.CookieJar{},
		}
		aceTask.Client.Jar.ImportCookies(aceTask.Billing_Profile.CookieString)

		log.Println("Initiating Session for Client 2:", Id)
		instance = newClient(Id, aceTask.Billing_Profile.Proxy)
		aceTask.Client2 = &nhttp.NhttpClient{
			Id:        Id,
			PInstance: instance,
			Jar:       &nhttp.CookieJar{},
		}
		aceTask.Client2.Jar.ImportCookies(aceTask.Billing_Profile.CookieString)

		log.Println("Initiating Session for Client 3:", Id)
		instance = newClient(Id, aceTask.Billing_Profile.Proxy)

		aceTask.Client3 = &nhttp.NhttpClient{
			Id:        Id,
			PInstance: instance,
			Jar:       &nhttp.CookieJar{},
		}
		aceTask.Client3.Jar.ImportCookies(aceTask.Billing_Profile.CookieString)

		// Grab t.ReqToken from cookies
		aceTask.ReqToken = nhttp.FindMatch(aceTask.Billing_Profile.CookieString, "RequestVerificationToken")
		log.Println(aceTask.Id, " Found ReqToken:", aceTask.ReqToken)
		aceTask.StartTask()
		saveErr := pudge.Set(TASK_FILE, Id, aceTask)
		if saveErr != nil {
			log.Println("Failing saving task for:", Id, "err", saveErr)
			return
		} else {
			log.Println("Saved task for:", Id)
			//log.Println("Task:", aceTask)
		}
	default:
		return
	}

	// * Login to account

	// * Save task

}

func deleteTask(Id string) bool {
	err := pudge.Delete(TASK_FILE, Id)
	if err != nil {
		log.Println("Error removing task (2): ", Id, "Error:", err)
		ipcIO.IpcIO.Send("log", "Failed removing task for: "+Id+" err: "+err.Error())
		return false
	}
	log.Println("Removed task ID: ", Id)
	return true
}

func getTask(Id string) (*structs.Task, error) {
	t := structs.Task{}
	err := pudge.Get(TASK_FILE, Id, &t)
	if err != nil {
		return &structs.Task{}, err
	}
	return &t, nil
}
