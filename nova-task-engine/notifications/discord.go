package notifications

import (
	"bytes"
	"encoding/json"
	"io/ioutil"
	"log"
	"net/http"
	"nova-task-engine/structs"
	"strconv"
	"strings"
	"time"
)

var footer = structs.Footer{
	Text:    "NOVA • Amazon Cloud Module • " + time.Now().UTC().Format(time.RFC822),
	IconUrl: "https://i.pinimg.com/originals/68/40/f3/6840f3293a5d4ddaa70ae6f1e32d93ca.png",
}

func Checkout(url string, email string, cr structs.CheckoutResult) {
	embed := structs.Embed{
		Color: "5177260",
		Author: structs.Author{
			Name: "🔥 NOVA - Successful Checkout",
		},
		Title: "Checkout! - " + cr.Item.Name,
		Url:   "https://amazon.com/dp/" + cr.Item.Sku,
		Fields: []structs.Field{
			{
				Name:   "Sku",
				Value:  cr.Sku,
				Inline: true,
			},
			// {
			// 	Name:   "Order ID",
			// 	Value:  order.OrderId,
			// 	Inline: true,
			// },
			// {
			// 	Name:   "Delivery Estimate",
			// 	Value:  order.DeliveryEstimate,
			// 	Inline: true,
			// },
			{
				Name:   "Price",
				Value:  "$" + cr.Price,
				Inline: true,
			},
			{
				Name:   "Version",
				Value:  "Full Cloud 2.1",
				Inline: true,
			},
			{
				Name:   "Account",
				Value:  "||" + email + "||",
				Inline: false,
			},
			{
				Name:   "IMPORTANT",
				Value:  "This item has been removed from your cloud task list. We advise you wait for the item to ship before adding it again.",
				Inline: false,
			},
		},
		Footer: footer,
	}
	msg := structs.DiscordMessage{
		Username: "Nova Cloud",
		Embeds:   []structs.Embed{embed},
	}

	SendHook(url, msg)
}

func TestFailed(url string, email string, updated bool, tr structs.TestResult) {
	title := "Adding"
	desc := "not"
	if updated {
		title = "Updating/Testing"
		desc = "no longer"
	}
	embed := structs.Embed{
		Color: "16711680",
		Author: structs.Author{
			Name: "🚩 NOVA - Account Issue",
		},
		Title:       "Account " + title + " Failed!",
		Description: "Your account failed the account test and is " + desc + " active on Nova Cloud. Please refer to the message details below to resolve this issue.",
		Fields: []structs.Field{
			{
				Name:   "Account",
				Value:  "||" + email + "||",
				Inline: false,
			},
			{
				Name:   "Details",
				Value:  tr.Message,
				Inline: false,
			},
		},
		Footer: footer,
	}
	msg := structs.DiscordMessage{
		Username: "Nova Cloud",
		Embeds:   []structs.Embed{embed},
	}
	SendHook(url, msg)
}
func AddUpdateSuccess(url string, email string, items int, updated bool) {
	title := "Added"
	word := "to"
	if updated {
		title = "Updated"
		word = "on"
	}
	embed := structs.Embed{
		Color: "5177260",
		Author: structs.Author{
			Name: "✅ NOVA - Account " + title,
		},
		Title:       "Account " + title + "!",
		Description: "Your account has been successfully " + strings.ToLower(title) + " " + word + " Nova Cloud.",
		Fields: []structs.Field{
			{
				Name:   "Account",
				Value:  "||" + email + "||",
				Inline: true,
			},
			{
				Name:   "Items Watching",
				Value:  strconv.Itoa(items),
				Inline: true,
			},
		},
		Footer: footer,
	}
	msg := structs.DiscordMessage{
		Username: "Nova Cloud",
		Embeds:   []structs.Embed{embed},
	}

	SendHook(url, msg)
}
func LoginFailed(url string, email string, message string) {
	embed := structs.Embed{
		Color: "16711680",
		Author: structs.Author{
			Name: "🚩 NOVA - Account Issue",
		},
		Title:       "Login Failed!",
		Description: "An error occured while trying to login to your account. Please check your credentials and try again.",
		Fields: []structs.Field{
			{
				Name:   "Account",
				Value:  "||" + email + "||",
				Inline: false,
			},
			{
				Name:   "Error",
				Value:  message,
				Inline: false,
			},
		},
		Footer: footer,
	}
	msg := structs.DiscordMessage{
		Username: "Nova Cloud",
		Embeds:   []structs.Embed{embed},
	}

	SendHook(url, msg)
}
func SendHook(url string, message structs.DiscordMessage) error {
	// sanitization check
	if url == "" {
		return nil
	}
	payload := new(bytes.Buffer)
	err := json.NewEncoder(payload).Encode(message)
	if err != nil {
		return err
	}

	resp, err := http.Post(url, "application/json", payload)
	if err != nil {
		return err
	}

	if resp.StatusCode != 200 && resp.StatusCode != 204 {
		defer resp.Body.Close()
		log.Println("Discord webhook failed - status:", resp.StatusCode, "err:", err, "wh:", url)
		responseBody, err := ioutil.ReadAll(resp.Body)
		if err != nil {
			return err
		}
		log.Println("Discord webhook failed - status:", resp.StatusCode, "body:", string(responseBody), "wh:", url)
		return nil
	}

	return nil
}
