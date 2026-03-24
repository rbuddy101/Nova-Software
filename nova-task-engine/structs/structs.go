package structs

type AccountLog struct {
	Type    string `json:"type"`
	Message string `json:"msg"`
}
type TestResult struct {
	Success   bool
	Message   string
	Cookies   string
	Sid       string
	AddressId string
}
type OrderDetails struct {
	OrderId          string
	DeliveryEstimate string
}
type CartResult struct {
	Success    bool
	Item       NovaItem
	Sku        string
	Method     string
	TurboPlace string
	PrimePopup bool
	Captcha    bool
	Attempts   int
	Price      string
	Rid        string
	Pid        string
	CSRF       string
	Saved      bool
	Timestamp  int64
	StatusCode int
	Error      error
	Carted     bool
}
type ClipResult struct {
	Success    bool
	Attempts   int
	StatusCode int
	Error      error
}
type FastClipResult struct {
	Success bool
	Body    string
	Error   error
}
type NormalPromoResult struct {
	Success bool
	Body    string
	Error   error
}
type ApplyPromoResult struct {
	Success    bool
	Body       string
	Error      error
	PromoValue string
}
type FastPromoResult struct {
	Success bool
	Body    string
	Error   error
}
type PromoResult struct {
	Success    bool
	Attempts   int
	StatusCode int
	Error      error
}
type ItemPageResult struct {
	Success bool
	Params  string
	Price   string
	Error   error
}
type CheckoutResult struct {
	Success       bool
	Duplicate     bool
	Captcha       bool
	FastClipped   bool
	NormalClipped bool
	Sku           string
	Item          NovaItem
	Method        string
	Price         string
	Attempts      int
	Timestamp     int64
	StatusCode    int
	Error         error
	Hook          string
}

type Message struct {
	Type string `json:"type"`
}

type ManageAcc struct {
	Type    string `json:"type"`
	Account string `json:"account"`
	Initial bool   `json:"initial,omitempty"`
}
type PingMessage struct {
	Sku     string `json:"sku"`
	OfferId string `json:"offerId"`
}
type FreebieMessage struct {
	Sku            string   `json:"sku"`
	OfferId        string   `json:"offerid"`
	Name           string   `json:"name"`
	OrigPrice      float32  `json:"origPrice"`
	NewPrice       float32  `json:"newPrice"`
	Img            string   `json:"img"`
	Discount       float32  `json:"discount"`
	DealDiscount   float32  `json:"dealDiscount"`
	Type           string   `json:"type"`
	ClipCodes      []string `json:"clipCodes"`
	Codes          []string `json:"codes"`
	IsClip         bool     `json:"isClip"`
	EncryptedCodes []string `json:"encryptedCodes"`
}
type NovaItem struct {
	ID          string `json:"_id"`
	Brand       string `json:"brand"`
	Category    string `json:"category"`
	Chip        string `json:"chip,omitempty"`
	Img         string `json:"img"`
	Name        string `json:"name"`
	Time        int    `json:"time"`
	OfferId     string `json:"offerId"`
	Price       string `json:"price"`
	Priority    string `json:"priority"`
	Site        string `json:"site"`
	Sku         string `json:"sku"`
	Subcategory string `json:"subcategory"`
	Index       int    `json:"index"`
	V           int    `json:"__v,omitempty"`
}
type SavedCart struct {
	Sku       string `bson:"sku"`
	Rid       string `bson:"rid"`
	Pid       string `bson:"pid"`
	Method    string `bson:"method"`
	Price     string `bson:"price"`
	Timestamp int64  `bson:"timestamp"`
}
type Metadata1Result struct {
	Success  bool   `json:"success,omitempty"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type AmazonProfile struct {
	SubscriptionID string      `json:"subscriptionID"`
	Acc_Email      string      `json:"acc_email"`
	Acc_Pass       string      `json:"acc_pass"`
	Nova_Email     string      `json:"nova_email"`
	Sid            string      `json:"sid"`
	AddressID      string      `json:"addressID"`
	CookieString   string      `json:"cookieString"`
	Webhook        string      `json:"webhook"`
	TurboCsrf      string      `json:"turboCsrf,omitempty"`
	BuyboxCsrf     string      `json:"buyboxCsrf,omitempty"`
	Prime          bool        `json:"prime,omitempty"`
	Items          []string    `json:"items"`
	Carts          []SavedCart `json:"carts,omitempty"`
	NeedsUpdate    string      `json:"needsUpdate"`
	CanTurbo       bool        `json:"canTurbo,omitempty"`
}

type UserAgent struct {
	AppName    string `json:"appName"`
	Connection struct {
		Downlink      float64 `json:"downlink"`
		EffectiveType string  `json:"effectiveType"`
		Rtt           int     `json:"rtt"`
	} `json:"connection"`
	Platform       string  `json:"platform"`
	PluginsLength  int     `json:"pluginsLength"`
	Vendor         string  `json:"vendor"`
	UserAgent      string  `json:"userAgent"`
	ViewportHeight int     `json:"viewportHeight"`
	ViewportWidth  int     `json:"viewportWidth"`
	DeviceCategory string  `json:"deviceCategory"`
	ScreenHeight   int     `json:"screenHeight"`
	ScreenWidth    int     `json:"screenWidth"`
	Weight         float64 `json:"weight"`
}
type TaskMsg struct {
	Task Task `json:"task"`
}

type Task struct {
	Site    string `json:"site"`
	Id      string `json:"id"`
	Running bool   `json:"running"`
}
