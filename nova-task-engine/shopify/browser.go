package shopify

import (
	"log"
	"strings"

	"github.com/go-rod/stealth"
	"github.com/playwright-community/playwright-go"
)

// Create Browser and go to specific url, return required local storage objects and cookie string, sends error if exists
func (t *ShopifyTask) GenerateSession(url string, selector string, localStorageNames []string) (bool, []LocalStorageItem, error) {

	storage := make([]LocalStorageItem, len(localStorageNames))
	cookieString := ""
	pw, err := playwright.Run()
	if err != nil {
		log.Println("could not start playwright: ", err)
		return false, nil, err

	}
	options := playwright.BrowserTypeLaunchOptions{Headless: playwright.Bool(false)}
	browser, err := pw.Chromium.Launch(options)
	if err != nil {
		log.Println("could not launch browser: ", err)
		return false, nil, err

	}
	context, err := browser.NewContext()
	if err != nil {
		log.Println("could not create context: ", err)
		return false, nil, err
	}

	page, err := context.NewPage()
	if err != nil {
		log.Println("could not create page: ", err)
		return false, nil, err
	}
	if err := page.AddInitScript(playwright.PageAddInitScriptOptions{
		Script: playwright.String(stealth.JS),
	}); err != nil {
		log.Println("Stealth Evasion failed: ", err)
	}
	// wait until netowrk idle

	if _, err = page.Goto(url); err != nil {
		log.Println("could not goto: ", err)
		return false, nil, err
	}
	log.Println("Going to url: ", url)
	if selector != "" {
		if _, err = page.WaitForSelector(selector); err != nil {
			log.Println("could not find selector: ", err)
			return false, nil, err
		}
		if err = page.Click(selector); err != nil {
			log.Println("could not click selector: ", err)
			return false, nil, err
		}

	}
	page.WaitForEvent("load")
	if len(localStorageNames) > 0 {
		cStorage, err := context.StorageState()
		if err != nil {
			log.Println("could not get storage state: ", err)
			return false, nil, err
		}
		storage, err = GetLocalStorage(cStorage, t.Domain, localStorageNames)
		if err != nil {
			log.Println("could not get local storage: ", err)
			return false, nil, err
		}
	} else {
		log.Println("Network Idle, skipping local storage")
	}
	cookies, err := context.Cookies()
	if err != nil {
		log.Println("could not get cookies: ", err)
		return false, nil, err
	}
	for _, v := range cookies {
		cookieString += v.Name + "=" + v.Value + ";"
	}

	log.Println("Cookie String Made: ", cookieString)
	log.Println("Scanned Context storage and build array: ", storage)
	if err = browser.Close(); err != nil {
		log.Fatalf("could not close browser: %v", err)
	}
	if err = pw.Stop(); err != nil {
		log.Fatalf("could not stop Playwright: %v", err)
	}
	if len(storage) == len(localStorageNames) {
		t.CookieString = cookieString
		return true, storage, err
	} else {
		return false, storage, err
	}
}

func GetLocalStorage(cStorage *playwright.StorageState, domain string, localStorageNames []string) ([]LocalStorageItem, error) {
	log.Println("Network Idle, grabbing local storage")
	lstorage := cStorage.Origins
	storage := make([]LocalStorageItem, len(localStorageNames))
	log.Println("Found Origin States: ", lstorage)
	for _, v := range lstorage {
		log.Println("Scanning Context storage Origin: ", v.Origin)
		if strings.Contains(v.Origin, domain) {
			log.Println("Found domain: ", domain)
			siteStorage := v.LocalStorage
			for _, s := range siteStorage {
				log.Println("Scanning Site storage: ", s.Name)
				for _, k := range localStorageNames {
					if s.Name == k {
						log.Println("Found Matching storage Name ", k)
						storage = append(storage, LocalStorageItem{Name: s.Name, Value: s.Value})
					}
				}
			}
		}

	}
	return storage, nil
}

func (t *ShopifyTask) OpenSession(url string, selector string, localStorageNames []string) (bool, []LocalStorageItem, error) {
	pw, err := playwright.Run()
	if err != nil {
		log.Println("could not start playwright: ", err)
		return false, nil, err

	}
	options := playwright.BrowserTypeLaunchOptions{Headless: playwright.Bool(false)}
	browser, err := pw.Chromium.Launch(options)
	if err != nil {
		log.Println("could not launch browser: ", err)
		return false, nil, err

	}
	context, err := browser.NewContext()
	if err != nil {
		log.Println("could not create context: ", err)
		return false, nil, err
	}
	domain := "https://" + t.Domain
	for name, value := range t.Client.Jar.Cookies {
		if value != "" && value != `""` {
			context.AddCookies(playwright.BrowserContextAddCookiesOptionsCookies{Name: &name, Value: &value, Domain: &domain})
		}
	}

	page, err := context.NewPage()
	if err != nil {
		log.Println("could not create page: ", err)
		return false, nil, err
	}
	if err := page.AddInitScript(playwright.PageAddInitScriptOptions{
		Script: playwright.String(stealth.JS),
	}); err != nil {
		log.Println("Stealth Evasion failed: ", err)
	}
	// wait until netowrk idle

	if _, err = page.Goto(url); err != nil {
		log.Println("could not goto: ", err)
		return false, nil, err
	}
	log.Println("Going to url: ", url)
	return true, nil, nil
}
