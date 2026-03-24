package amazon

import (
	"encoding/base64"
	"encoding/json"
	"errors"
	"io/ioutil"
	"log"
	"net/http"
	"net/url"
	db "nova-cloud/database"
	"nova-cloud/encryption"
	"nova-cloud/nhttp"
	"nova-cloud/structs"
	"nova-cloud/utils"
	"os"
	"regexp"
	"strings"
)

type LoginResult struct {
	Success   bool
	Status    int
	Error     string
	Cookies   string
	Sid       string
	AddressId string
	CanTurbo  bool
	Client    *nhttp.NhttpClient
	UserAgent structs.UserAgent
}
type AmzLogin struct {
	Client    nhttp.NhttpClient
	UserAgent structs.UserAgent
	Email     string
	Password  string
	Md1       structs.Metadata1Result
	Jar       nhttp.CookieJar
	Captcha   string
}

func Login(acc structs.AmazonProfile) LoginResult {
	password, err := encryption.Decrypt(acc.Acc_Pass)
	if err != nil {
		return LoginResult{Success: false, Error: err.Error()}
	}

	md1, err := AmzMd1(acc.Acc_Email, password)
	attempt := 0
	for (err != nil || !md1.Success) && attempt < 10 {
		utils.Delay(2000 * attempt)
		attempt++
		md1, err = AmzMd1(acc.Acc_Email, password)
	}
	if err != nil || !md1.Success {
		// log.Println("md1:", md1, err)
		return LoginResult{Success: false, Error: "Metadata1 api failed"}
	}
	proxy := GetCloudIP(acc.SubscriptionID)  //(acc.SubscriptionID)
	clientId := nhttp.GetClientFromIP(proxy) //"localproxy" //
	ua := utils.RandUADesktop()
	client := &nhttp.NhttpClient{
		Id:  clientId, //todo: make sure proteus references
		Jar: &nhttp.CookieJar{},
	}
	login := &AmzLogin{
		Client:    *client,
		UserAgent: ua,
		Email:     acc.Acc_Email,
		Password:  password,
		Md1:       md1,
	}

	// * GET sign in page
	page, err := login.getSignInPage()
	attempt = 0
	for (page.Status != 200 || !strings.Contains(page.Body, "auth-validate-form")) && attempt < 10 {
		utils.Delay(2000 * attempt)
		attempt++
		page, err = login.getSignInPage()
	}
	if err != nil {
		return LoginResult{Success: false, Status: page.Status, Error: "getSignInPage:" + err.Error()}
	} else if page.Status != 200 || !strings.Contains(page.Body, "auth-validate-form") {
		log.Println("Get Sign in failed with code: ", page.Status)
		log.Println("Get Sign in Contained Auth Validate Form: ", strings.Contains(page.Body, "auth-validate-form"))
		return LoginResult{Success: false, Status: page.Status, Error: "getSignInPage"}
	}

	// * POST email
	reqEmail, err := login.postEmail(page)
	attempt = 0
	for (reqEmail.Status != 200 || !strings.Contains(reqEmail.Body, acc.Acc_Email)) && attempt < 4 {
		utils.Delay(2000 * attempt)
		attempt++
		reqEmail, err = login.postEmail(page)
	}
	if strings.Contains(reqEmail.Body, "cannot find an account") {
		return LoginResult{Success: false, Status: reqEmail.Status, Error: "Email Incorrect"}
	}

	if err != nil {
		return LoginResult{Success: false, Status: reqEmail.Status, Error: "postEmail:" + err.Error()}
	} else if reqEmail.Status != 200 || !strings.Contains(reqEmail.Body, acc.Acc_Email) {
		return LoginResult{Success: false, Status: reqEmail.Status, Error: "Login blocked by Amazon, Please make sure your account is not locked"}
	}

	// * POST password
	reqPass, err := login.postPassword(reqEmail, "")
	attempt = 0
	for (reqPass.Status != 302) && attempt < 3 {
		utils.Delay(2000 * attempt)
		attempt++
		reqPass, err = login.postPassword(reqEmail, "")
		if strings.Contains(reqPass.Body, "password is incorrect") {
			log.Println("MD1: ", login.Md1, " Email: ", login.Email)
			return LoginResult{Success: false, Status: reqPass.Status, Error: "Password Incorrect"}
		}
		log.Println("reqCheck Before 2fa: ", reqPass.Status)
		log.Println("reqCheck Before 2fa: ", reqPass.Location())
	}
	if err != nil {
		return LoginResult{Success: false, Status: reqPass.Status, Error: "postPassword:" + err.Error()}
	}
	if strings.Contains(reqPass.Body, "password is incorrect") {
		log.Println("MD1: ", login.Md1, " Email: ", login.Email)
		return LoginResult{Success: false, Status: reqPass.Status, Error: "Password Incorrect"}
	}

	// * handle captcha
	if login.Captcha != "" {
		login.Captcha, err = login.SolveCaptcha(login.Captcha)
		if err != nil {
			return LoginResult{Success: false, Status: reqPass.Status, Error: "SolveCaptcha:" + err.Error()}
		}

		reqPass, err = login.postPassword(reqPass, "")
		if err != nil {
			return LoginResult{Success: false, Status: reqPass.Status, Error: "postPassword:" + err.Error()}
		}
		if strings.Contains(reqPass.Body, "password is incorrect") {
			log.Println("MD1: ", login.Md1, " Email: ", login.Email)
			return LoginResult{Success: false, Status: reqPass.Status, Error: "Password Incorrect"}
		}
	}

	//todo: fix 2fa

	// * Check for 2fa
	twofa := is2faPage(reqPass)
	reqCheck := nhttp.NhttpResp{}
	if !twofa {
		reqCheck = reqPass
	} else {
		// log.Println("2fa")
		i, twofaAttempts := 0, 5
		for (twofa || login.Captcha != "") && i < twofaAttempts {
			req2faPage, err := login.get2faPage(reqPass)
			if err != nil {
				return LoginResult{Success: false, Status: req2faPage.Status, Error: "get2faPage:" + err.Error()}
			}

			newSignInUrl := utils.GetHtmlVal(req2faPage.Body, "openid.return_to")
			newSignInUrl = strings.Replace(newSignInUrl, "&amp;", "&", -1)

			log.Println("2fa Page Status: ", req2faPage.Status)
			log.Println("2fa Page Location: ", req2faPage.Location())
			utils.Delay(30000)
			log.Println("Trying new Sign in url: ", newSignInUrl)
			reqCheck, _ = login.postPassword(reqEmail, newSignInUrl)
			log.Println("reqCheck Before Cap Status: ", reqCheck.Status)
			log.Println("reqCheck Before Cap Location: ", reqCheck.Location())
			if err != nil {
				log.Println("reqCheck in Before Cap Error: ", err)
			}
			if strings.Contains(reqCheck.Body, "password is incorrect") {
				log.Println("MD1: ", login.Md1, " Email: ", login.Email)
				err = ioutil.WriteFile("passincorrectb4cap.txt", []byte(reqCheck.Body), 0644)
				if err != nil {
					log.Println(err)
				}
				return LoginResult{Success: false, Status: reqPass.Status, Error: "ENSURE EMAIL FORWARDING IS SET UP https://guide.novabots.org/general/email-forwarding"}
			}

			// * handle captcha
			if login.Captcha != "" {
				log.Println("reqCheck in Cap Status: ", reqCheck.Status)
				login.Captcha, err = login.SolveCaptcha(login.Captcha)
				if err != nil {
					return LoginResult{Success: false, Status: reqCheck.Status, Error: "SolveCaptcha:" + err.Error()}
				}
				reqCheck, err := login.postPassword(reqEmail, "")

				if err != nil {
					return LoginResult{Success: false, Status: reqCheck.Status, Error: "postPassword:" + err.Error()}
				}
				if strings.Contains(reqCheck.Body, "password is incorrect") {
					log.Println("MD1: ", login.Md1, " Email: ", login.Email)
					return LoginResult{Success: false, Status: reqPass.Status, Error: "ENSURE EMAIL FORWARDING IS SET UP https://guide.novabots.org/general/email-forwarding"}
				}

			}
			twofa = is2faPage(reqCheck)
			i++
		}
		if twofa {
			return LoginResult{Success: false, Status: reqCheck.Status, Error: "Failed to verify 2fa, YOU NEED EMAIL FORWARDING SET UP https://guide.novabots.org/general/email-forwarding"}
		}
	}
	// * Verify login

	if strings.Contains(reqCheck.Location(), "/ap/mfa") {
		return LoginResult{Success: false, Status: reqCheck.Status, Error: "You're using the wrong type of 2fa, only email forwarding is accepted. Remove other 2fa types and mobile number, READ THE GUIDE - https://guide.novabots.org/general/email-forwarding"}
	}
	if !isLoggedIn(reqCheck) {
		if reqCheck.Status == 200 {
			err = ioutil.WriteFile("200failedbody.txt", []byte(reqCheck.Body), 0644)
			if err != nil {
				log.Println(err)
			}
			if strings.Contains(reqCheck.Body, "approve the notification sent to") {
				return LoginResult{Success: false, Status: reqCheck.Status, Error: "2FA Failed, please make sure email forwarding is set up READ THE GUIDE - https://guide.novabots.org/general/email-forwarding"}
			}

		} else if reqCheck.Status == 302 {
			req2faPage, _ := login.get2faPage(reqCheck)
			err = ioutil.WriteFile("302failedbody.txt", []byte(req2faPage.Body), 0644)
			if err != nil {
				log.Println(err)
			}
			if strings.Contains(req2faPage.Body, "accountfixup") {
				return LoginResult{Success: false, Status: reqPass.Status, Error: "Account L:ogin Failed due to mobile number pop-up. Please login to your account in the browser and decline the request to add a mobile number"}
			}
			return LoginResult{Success: false, Status: reqCheck.Status, Error: "Sign in failed"}
		}
		return LoginResult{Success: false, Status: reqCheck.Status, Error: "Sign in failed"}

	}

	reqPayment, err := login.getPaymentPage()
	attempt = 0
	for (reqPayment.Status != 200) && attempt < 5 {
		utils.Delay(2000 * attempt)
		attempt++
		reqPayment, err = login.getPaymentPage()
	}

	if err != nil {
		return LoginResult{Success: false, Status: reqPayment.Status, Error: "1click:" + err.Error()}
	}

	//parse payment page for addressid and update db
	addressId := utils.GetHtmlVal(reqPayment.Body, "unifiedLocation1ClickAddress")

	canTurbo := login.hasOneClick(reqPayment)

	// * 1click
	if canTurbo {
		req1click, err := login.postOneClick(reqPayment)
		attempt = 0
		for (req1click.Status != 200) && attempt < 10 {
			utils.Delay(2000 * attempt)
			attempt++
			req1click, err = login.postOneClick(reqPayment)
		}
		if err != nil {
			return LoginResult{Success: false, Status: req1click.Status, Error: "postOneClick:" + err.Error()}
		}
		if req1click.Status != 200 {
			return LoginResult{Success: false, Status: req1click.Status, Error: "postOneClick"}
		}
	}

	sid, found := utils.Between(reqCheck.Cookies, "session-id=", ";")
	if !found {
		return LoginResult{Success: false, Error: "Sign in failed. Could not find session-id"}
	}
	return LoginResult{Success: true, Status: reqCheck.Status, Cookies: reqCheck.Cookies, Sid: sid, Client: client, UserAgent: ua, AddressId: addressId, CanTurbo: canTurbo}
}
func is2faPage(resp nhttp.NhttpResp) bool {
	return strings.Contains(resp.Location(), "/ap/challenge")
	// return strings.Contains(body, "resend-approval-link") || strings.Contains(body, "/ap/cvf/approval/resend")
}
func isLoggedIn(resp nhttp.NhttpResp) bool {
	log.Println("IsLoggedIn Error Box: ", utils.GetHtmlVal(resp.Body, "#auth-error-message-box > div > div > ul > li > span"))
	log.Println("IsLoggedIn Location: ", resp.Location())
	log.Println("IsLoggedIn Status: ", resp.Status)
	log.Println("IsLoggedIn Contains Main Cookie: ", strings.Contains(resp.Cookies, "at-main"))
	return resp.Status == 302 && !strings.Contains(resp.Location(), "/ap/signin") && strings.Contains(resp.Cookies, "at-main")
	// return resp.Status == 200 && strings.Contains(resp.Body, "Sign Out") && !strings.Contains(resp.Body, "Hello, Sign in")
}
func (al *AmzLogin) postPassword(resp nhttp.NhttpResp, extendedUrl string) (nhttp.NhttpResp, error) {
	reqUrl := "/ap/signin"
	if extendedUrl != "" {
		reqUrl = extendedUrl
	}
	appActionToken := utils.GetHtmlVal(resp.Body, "appActionToken")
	openID := utils.GetHtmlVal(resp.Body, "openid.return_to")
	prevRID := utils.GetHtmlVal(resp.Body, "prevRID")
	workflowState := utils.GetHtmlVal(resp.Body, "workflowState")
	data := [][]string{
		{"appActionToken", appActionToken},
		{"appAction", "SIGNIN_PWD_COLLECT"},
		{"metadata1", al.Md1.Password},
		{"openid.return_to", openID},
		{"prevRID", prevRID},
		{"workflowState", workflowState},
		{"email", al.Email},
		{"email", al.Email},
		{"password", al.Password},
		{"encryptedPasswordExpected", ""},
		{"rememberMe", "true"},
	}
	if al.Captcha != "" {
		data = append(data, []string{"guess", al.Captcha})
	}
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", "https://www.amazon.com/ap/signin"},
	}
	nreq := nhttp.NhttpReq{
		UserAgent:       al.UserAgent,
		Url:             reqUrl,
		Method:          "POST",
		Headers:         headers,
		Data:            data,
		DecodeBody:      true,
		FollowRedirects: false,
	}
	resp, err := al.Client.DoReq(nreq)
	if err != nil {
		return resp, err
	}
	al.Captcha = al.GetCaptchaUrl(resp, "auth-captcha-image")
	if al.Captcha != "" {
		log.Println("Captcha found: ", al.Captcha)
		return resp, nil
	}
	return resp, nil
}
func (al *AmzLogin) postEmail(resp nhttp.NhttpResp) (nhttp.NhttpResp, error) {
	appActionToken := utils.GetHtmlVal(resp.Body, "appActionToken")
	openID := utils.GetHtmlVal(resp.Body, "openid.return_to")
	prevRID := utils.GetHtmlVal(resp.Body, "prevRID")
	workflowState := utils.GetHtmlVal(resp.Body, "workflowState")

	data := [][]string{
		{"appActionToken", appActionToken},
		{"appAction", "SIGNIN_PWD_COLLECT"},
		{"subPageType", "SignInClaimCollect"},
		{"openid.return_to", openID},
		{"prevRID", prevRID},
		{"workflowState", workflowState},
		{"email", al.Email},
		{"password", ""},
		{"create", "0"},
		{"metadata1", al.Md1.Email},
	}

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", "https://www.amazon.com/ap/signin"},
	}
	nreq := nhttp.NhttpReq{
		UserAgent:  al.UserAgent,
		Url:        "/ap/signin",
		Method:     "POST",
		Headers:    headers,
		Data:       data,
		DecodeBody: true,
	}

	resp, err := al.Client.DoReq(nreq)
	if err != nil {
		return resp, err
	}
	return resp, nil
}
func (al *AmzLogin) getSignInPage() (nhttp.NhttpResp, error) {
	reqUrl := "/ap/signin?openid.pape.max_auth_age=0&openid.return_to=https%3A%2F%2Fwww.amazon.com%2F%3Fref_%3Dnav_custrec_signin&openid.identity=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.assoc_handle=usflex&openid.mode=checkid_setup&openid.claimed_id=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0%2Fidentifier_select&openid.ns=http%3A%2F%2Fspecs.openid.net%2Fauth%2F2.0&"

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", "https://www.amazon.com/"},
	}

	nreq := nhttp.NhttpReq{
		UserAgent:  al.UserAgent,
		Url:        reqUrl,
		Method:     "GET",
		Headers:    headers,
		DecodeBody: true,
	}
	resp, err := al.Client.DoReq(nreq)
	if err != nil {
		return resp, err
	}
	return resp, nil
}
func (al *AmzLogin) get2faPage(resp nhttp.NhttpResp) (nhttp.NhttpResp, error) {
	reqUrl := resp.Location()
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", "https://www.amazon.com/"},
	}

	nreq := nhttp.NhttpReq{
		UserAgent:       al.UserAgent,
		Url:             reqUrl,
		Method:          "GET",
		Headers:         headers,
		DecodeBody:      true,
		FollowRedirects: true,
	}
	resp, err := al.Client.DoReq(nreq)

	if err != nil {
		return resp, err
	}
	return resp, nil
}

func (al *AmzLogin) getPaymentPage() (nhttp.NhttpResp, error) {
	reqUrl := "https://www.amazon.com/cpe/yourpayments/settings/manageoneclick?ref_=v1c_title"
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", "https://www.amazon.com/"},
	}

	nreq := nhttp.NhttpReq{
		UserAgent:       al.UserAgent,
		Url:             reqUrl,
		Method:          "GET",
		Headers:         headers,
		DecodeBody:      true,
		FollowRedirects: true,
	}
	resp, err := al.Client.DoReq(nreq)

	if err != nil {
		return resp, err
	}
	return resp, nil
}
func (al *AmzLogin) postOneClick(resp nhttp.NhttpResp) (nhttp.NhttpResp, error) {
	ppw_ubid, found := utils.Between(resp.Body, `browserUbid":"`, `"}`)
	if !found {
		return resp, errors.New("browserUbid not found")
	}
	ppw_widgetState := utils.GetHtmlVal(resp.Body, "ppw-widgetState")
	customerID, found := utils.Between(resp.Body, `customerID":"`, `"`)
	if !found {
		return resp, errors.New("customerID not found")
	}
	data := [][]string{
		{"ppw-jsEnabled", "true"},
		{"ppw-ubid", ppw_ubid},
		{"ppw-isOneClickEnabled", "true"},
		{"ppw-widgetEvent", "UpdateBrowserOneClickStatusEvent"},
		{"ppw-widgetState", ppw_widgetState},
	}
	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-dest", "document"},
		{"sec-fetch-user", "?1"},
		{"upgrade-insecure-requests", "1"},
		{"referer", "https://www.amazon.com/cpe/yourpayments/settings/manageoneclick?ref_=v1c_title"},
		{"x-requested-with", "XMLHttpRequest"},
	}
	nreq := nhttp.NhttpReq{
		UserAgent:       al.UserAgent,
		Url:             "/payments-portal/data/widgets2/v1/customer/" + customerID + "/continueWidget",
		Method:          "POST",
		Headers:         headers,
		Data:            data,
		DecodeBody:      true,
		FollowRedirects: true,
	}

	resp, err := al.Client.DoReq(nreq)

	if err != nil {
		return resp, err
	}

	return resp, nil
}
func (al *AmzLogin) SolveCaptcha(reqUrl string) (string, error) {
	defer func() {
		if r := recover(); r != nil {
			log.Println("Recovered SolveCaptcha Error:", r)
		}
	}()

	resp, err := http.Get(reqUrl)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	captchaImage, err := ioutil.ReadAll(resp.Body)
	if err != nil {
		return "", err
	}
	resbytes := []byte(captchaImage)
	base64Encoding := base64.StdEncoding.EncodeToString(resbytes)

	//solve amazon captcha on monitor

	client := http.Client{}
	solverURL := os.Getenv("AMAZON_CAPTCHA_SOLVER_URL")
	if solverURL == "" {
		return "", errors.New("amazon captcha solver url not configured")
	}
	req, _ := http.NewRequest("POST", solverURL, strings.NewReader((`base64=` + url.PathEscape(base64Encoding))))
	req.Header.Add("accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9")
	req.Header.Add("authorization", "novabotamzcap")
	req.Header.Add("Content-Type", "application/x-www-form-urlencoded")

	Capresp, err := client.Do(req)

	if err != nil {
		if Capresp != nil {
			Capresp.Body.Close()
		}
		client.CloseIdleConnections()
		req.Close = true
		return "", err
	}

	// * Ensure request closes
	defer Capresp.Body.Close()
	defer client.CloseIdleConnections()
	req.Close = true
	log.Println("Captcha Solve Response Code: ", Capresp.Status)
	if Capresp.Status != "200 OK" {

		return "", errors.New("captcha not solved")
	}
	bodyBytes, err := ioutil.ReadAll(Capresp.Body)
	if err != nil {
		if Capresp != nil {
			Capresp.Body.Close()
		}
		client.CloseIdleConnections()
		req.Close = true
		return "", err
	}

	//parse json
	var message struct {
		Data string `json:"data"`
	}
	if err := json.Unmarshal([]byte(bodyBytes), &message); err != nil {
		log.Println(err)
		return "", err
	}
	log.Println("captcha result:", message.Data)
	return message.Data, nil
}

func (al *AmzLogin) GetCaptchaUrl(resp nhttp.NhttpResp, name string) string {
	re0 := regexp.MustCompile("src=\"(https://opfcaptcha-prod.s3.amazonaws.com(.*?))\"")
	re1 := regexp.MustCompile(name + "\"(\\s+)src=\"(.*?)\"")
	re2 := regexp.MustCompile("src=\"(.*?)\"(\\s+)id=\"" + name + "\"")
	re3 := regexp.MustCompile(name + "'(\\s+)src='(.*?)'")
	re4 := regexp.MustCompile(name + "\"(.*?)src=\"(.*?)\"")

	m0 := re0.FindStringSubmatch(resp.Body)
	m1 := re1.FindStringSubmatch(resp.Body)
	m2 := re2.FindStringSubmatch(resp.Body)
	m3 := re3.FindStringSubmatch(resp.Body)
	m4 := re4.FindStringSubmatch(resp.Body)

	if len(m0) > 0 {
		return strings.Replace(m0[1], "&amp;", "&", -1)
	}
	if len(m1) > 0 {
		return strings.Replace(m1[2], "&amp;", "&", -1)
	}
	if len(m2) > 0 {
		return strings.Replace(m2[1], "&amp;", "&", -1)
	}
	if len(m3) > 0 {
		return strings.Replace(m3[2], "&amp;", "&", -1)
	}
	if len(m4) > 0 {
		return m4[2]
	}
	return ""
}

func (al *AmzLogin) hasOneClick(resp nhttp.NhttpResp) bool {
	return strings.Contains(strings.ToLower(resp.Body), "1-click")
}

func GetCloudIP(subId string) string {
	ip := db.GetCloudIP(subId)
	if ip != "" {
		return ip
	}
	ip = db.GetUnusedCloudIP()
	db.UseCloudIP(subId, ip)
	return ip
}
