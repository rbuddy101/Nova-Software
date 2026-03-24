package amazon

import (
	"fmt"
	"log"
	db "nova-cloud/database"
	"nova-cloud/structs"
	"nova-cloud/utils"
	"strconv"
	"strings"
)

func (task *AmazonTask) getSavedCart() structs.CartResult {
	savedCart := db.GetCart(task.Account.SubscriptionID, task.Sku)
	cartResult := structs.CartResult{}
	if savedCart.Sku == "" {
		return cartResult
	}
	cartResult = structs.CartResult{
		Success:   true,
		Sku:       savedCart.Sku,
		Item:      task.Item,
		Rid:       savedCart.Rid,
		Pid:       savedCart.Pid,
		Method:    savedCart.Method,
		Price:     savedCart.Price,
		Saved:     true,
		Timestamp: savedCart.Timestamp,
	}
	if strings.Contains(cartResult.Method, "turbo") {
		cartResult.CSRF = task.Account.TurboCsrf
	} else {
		cartResult.CSRF = task.Account.BuyboxCsrf
	}
	return cartResult
}
func getRandReferer() string {
	referer := []string{
		"sa_menu",
		"ppx_yo_dt_b_asin_title_o00_s00",
		"crt_ewc_img_oth_" + strconv.Itoa(utils.RandInt(1, 25)),
		"yo_ii_img",
		`ewc_pr_img_` + strconv.Itoa(utils.RandInt(1, 10)),
		`ox_sc_act_title_` + strconv.Itoa(utils.RandInt(1, 10)),   // click product link from cart
		`ox_sc_saved_title_` + strconv.Itoa(utils.RandInt(1, 10)), // click product image from cart saved
		`pd_d_dss_r_` + strconv.Itoa(utils.RandInt(1, 10)),        // suggested products carosel
	}
	return referer[utils.RandInt(0, len(referer)-1)]
}
func (task *AmazonTask) tlog(msgs ...interface{}) {
	str := ""
	for index := 0; index < len(msgs); index++ {
		str1 := fmt.Sprintf("%v", msgs[index])
		str += " " + str1
	}
	log.Println("[", task.Account.Acc_Email, task.Sku, task.Temp, "]:"+str)
}
