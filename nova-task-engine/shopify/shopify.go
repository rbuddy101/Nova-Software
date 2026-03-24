package shopify

import (
	"log"
	"nova-task-engine/utils"

	"github.com/recoilme/pudge"
)

const SESSIONS_FILE = "./db/sessions"

func (t *ShopifyTask) InitTask() {
	session := &ShopifySession{}

	switch t.Domain {
	case "funko.com":
		success, storage, err := t.GenerateSession("https://www.funko.com/shop-all", "#nf-automated-collection-stock-and-save-promo > div > div > div.row.no-gutter > div > div > div > div > div > div > div.commerce-items-container.small-12.no-cell-padding.row.no-gutter.medium-9.large-10 > div.commerce-sort-container.small-12.no-cell-padding.no-gutter > div.row.commerce-product-container.no-gutter > div:nth-child(1)", []string{"production.cartId"})
		if success {
			t.GraphQLData.CartId = storage[0].Value // gets cart ID
			t.Client.Jar.ImportCookies(t.CookieString)
			session.CookieString = t.CookieString
			session.LocalStorageItems = storage
		} else if err != nil {
			log.Println("Failed to init Funko Task: ", err)
		}

	case "hatclub.com", "creations.mattel.com", "store.tomsachs.com":
		success, _, err := t.GenerateSession("https://www."+t.Domain, "", []string{})
		if success {
			session.CookieString = t.CookieString
		} else if err != nil {
			log.Println("Failed to init Task: ", err)
		}
	default:
		log.Println("Failed to init Task for unknown domain: ", t.Domain)
		return

	}

	Id := t.Acc_Email + "-" + t.Domain
	saveErr := pudge.Set(SESSIONS_FILE, Id, session)
	if saveErr != nil {
		log.Println("Failing saving session for Account:", t.Acc_Email, " Domain: ", t.Domain, " err", saveErr)
		return
	} else {
		log.Println("Saved session for Account:", t.Acc_Email, " Domain: ", t.Domain)

	}
}

func (t *ShopifyTask) StartTask(items ShopifyRestock) {
	switch t.Domain {
	case "funko.com":
	//	go t.FunkoCheckout(items)
	case "hatclub.com", "creations.mattel.com", "store.tomsachs.com":
		go t.NormalCheckout(items)
	default:
		log.Println("Failed to start Task for unknown domain: ", t.Domain)
	}
}

func (t *ShopifyTask) NormalCheckout(items ShopifyRestock) {
	// detemrine which items to try as they were recieved in the restock message
	// make ShopifyRestock Array
	itemsToTry := make([]ShopifyItem, len(t.Sizes))

	for _, item := range items.Items {
		if t.Sizes[item.Size] != "" {
			itemsToTry = append(itemsToTry, item)
		}
	}
	// Atc loop
	if len(itemsToTry) > 0 {
		atcResult := t.NormalATC(itemsToTry)

		// if atc success checkout loop
		if atcResult.Success {
			placeOrderResult := t.NormalPlaceOrder()
			if placeOrderResult.Success {
				log.Println("Checkout Success: ", t.Acc_Email, " Domain: ", t.Domain)
			} else {
				log.Println("Failed to ATC Loop: ", t.Acc_Email, " Domain: ", t.Domain)
			}
		} else {
			log.Println("Failed to Checkout Loop: ", t.Acc_Email, " Domain: ", t.Domain)
		}
		// return checkout result
	} else {
		log.Println("No items to try for Account:", t.Acc_Email, " Domain: ", t.Domain)
	}

}

func (t *ShopifyTask) NormalATC(items []ShopifyItem) ShopfyCheckoutResult {
	atcResult := ShopfyCheckoutResult{Success: false}
	for i := 0; i < t.Attempts; i++ {
		for _, item := range items {
			atcRequest := t.ShopifyAtcRequest(item)
			if atcRequest.Success {
				atcResult.Success = true
				t.Item = item
				break
			} else {
				log.Println("Failed to ATC: ", item.Id, " Size: ", item.Size)
				i++
			}
			if i == t.Attempts {
				break
			}
			utils.Delay(t.Delay)
		}
	}

	return atcResult
}

func (t *ShopifyTask) NormalPlaceOrder() ShopfyCheckoutResult {
	placeOrderResult := ShopfyCheckoutResult{Success: false}
	for i := 0; i < t.Attempts; i++ {
		atcRequest := t.ShopifyPlaceOrderRequest()
		if atcRequest.Success {
			placeOrderResult.Success = true
			break
		} else {
			log.Println("Failed to Checkout: ", t.Item.Id, " Size: ", t.Item.Size)
			i++
		}
		if i == t.Attempts {
			break
		}
		utils.Delay(t.Delay)

	}

	return placeOrderResult

}
