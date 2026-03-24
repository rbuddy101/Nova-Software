package ace

import (
	"nova-task-engine/nhttp"
)

type TaskAceMsg struct {
	Task AceTask `json:"task"`
}
type AceTask struct {
	Id                       string             `json:"id"`
	Sku                      string             `json:"sku"`
	Mode                     string             `json:"mode"`
	Site                     string             `json:"site"`
	Billing_Profile          Billing_Profile    `json:"billing_profile"`
	Client                   *nhttp.NhttpClient `json:"client"`
	Client2                  *nhttp.NhttpClient `json:"client2"`
	Client3                  *nhttp.NhttpClient `json:"client3"`
	Status                   string             `json:"status"`
	Keywords                 string             `json:"keywords"`
	Min_Ace_Price            string             `json:"min_ace_price"`
	ReqToken                 string             `json:"req_token"`
	ChromePath               string             `json:"chrome_path"`
	LoginToken               string             `json:"login_token"`
	TaxPercent               float64            `json:"tax_percent"`
	ShippingPrice            string             `json:"shipping_price"`
	CustomerGUID             string             `json:"customer_guid"`
	Authorization            string             `json:"authorization"`
	Secchua                  string             `json:"secchua"`
	SubTotal                 string             `json:"sub_total"`
	Total                    string             `json:"total"`
	CustomerProfileId        string             `json:"customer_profile_id"`
	CustomerPaymentProfileId string             `json:"customer_payment_profile_id"`
	OldPid                   int64              `json:"old_pid"`
	LastPid                  int64              `json:"last_pid"`
	SiteKey                  string             `json:"site_key"`
	Carted                   bool               `json:"carted"`
	FoundItems               bool               `json:"foundItems"`
	HasBackup                bool               `json:"hasBackup"`
	UseBackup                bool               `json:"useBackup"`
	PidChosen                int64              `json:"pid_chosen"`
	PreLoadPrice             float32            `json:"pre_load_price"`
	Hook                     string             `json:"hook"`
	PidOOS                   bool               `json:"pid_oos"`
	End                      bool               `json:"end"`
}

type Cookie struct {
	Name     string  `json:"name"`
	Value    string  `json:"value"`
	Expires  float64 `json:"expires"`
	HttpOnly bool    `json:"httpOnly"`
	Domain   string  `json:"domain"`
	Secure   bool    `json:"secure"`
	SameSite string  `json:"sameSite"`
	Path     string  `json:"path"`
}
type Billing_Profile struct {
	Card_Expiration      string     `json:"card_expiration"`
	Card_Number          string     `json:"card_number"`
	Card_Security        string     `json:"card_security"`
	Card_Type            string     `json:"card_type"`
	Card_Exp_MM          string     `json:"card_exp_mm"`
	Card_Exp_YY          string     `json:"card_exp_yy"`
	Card_Number_Backup   string     `json:"card_number_backup"`
	Card_Security_Backup string     `json:"card_security_backup"`
	Card_Type_Backup     string     `json:"card_type_backup"`
	Card_Exp_MM_Backup   string     `json:"card_exp_mm_backup"`
	Card_Exp_YY_Backup   string     `json:"card_exp_yy_backup"`
	CookieString         string     `json:"cookieString"`
	CookiesObject        []Cookie   `json:"cookiesObject"`
	Domain               string     `json:"domain"`
	Email                string     `json:"email"`
	Password             string     `json:"password"`
	First_Name           string     `json:"first_name"`
	Last_Name            string     `json:"last_name"`
	Module               string     `json:"module"`
	Proxy                string     `json:"proxy"`
	Sid                  string     `json:"sid"`
	State                string     `json:"state"`
	Status               string     `json:"status"`
	Street               string     `json:"street"`
	Type                 string     `json:"type"`
	Unit                 string     `json:"unit"`
	User_Agent           User_Agent `json:"user_agent"`
	Zip                  string     `json:"zip"`
	Phone                string     `json:"phone"`
	Shipping_Email       string     `json:"shipping_email"`
	City                 string     `json:"city"`
	Id                   string     `json:"id"`
	Index                int32      `json:"index"`
	ShippingAddressId    string     `json:"shippingAddressId"`
	BillingAddressId     string     `json:"billingAddressId"`
}
type User_Agent struct {
	Type   string `json:"type"`
	String string `json:"string"`
}

type ScottyRequestResult struct {
	Success bool   `json:"success,omitempty"`
	Error   error  `json:"error,omitempty"`
	Token   string `json:"token,omitempty"`
}

type ScottyResponseJSON struct {
	ErrorCode int32 `json:"errorCode,omitempty"`
}

type ScottyItem struct {
	Name      string  `json:"name"`
	ProductId string  `json:"productId"`
	Sku       string  `json:"sku"`
	Price     float32 `json:"price"`
}
type ScottyMonitorResult struct {
	Success bool
	Items   []ScottyItem
}

type ScottyCheckoutPageResult struct {
	Success bool
	Error   error
}

type PayNowResponse struct {
	GatewayResponse PayNowIds `json:"gatewayResponse"`
}
type PayNowIds struct {
	CustomerPaymentProfileId string `json:"customerPaymentProfileId"`
	CustomerProfileId        string `json:"customerProfileId"`
}

type TaskUpdate struct {
	Id     string `json:"id"`
	Status string `json:"status"`
}
type SavedCaptcha struct {
	Token string
	Time  int64
}
