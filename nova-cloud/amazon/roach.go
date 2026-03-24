package amazon

import (
	"nova-cloud/nhttp"
	"nova-cloud/structs"
	"nova-cloud/utils"

	"github.com/google/uuid"
)

func (t *AmazonTask) atcDispatch(lastRid string) structs.CartResult {
	method := "cart-dispatch"
	/*
		/gp/item-dispatch/ref=pd_day0fbt_crt_atc_a_3/144-6404406-2639701?
		pd_rd_w=A5Ieu
		&pf_rd_p=bcb8482a-3db5-4b0b-9f15-b86e24acdb00
		&pf_rd_r=X5KNTHTBA6PNNGZGV3DZ&
		pd_rd_r=6b46b0c9-79c1-4a7c-a657-d708c6c05cf6
		&pd_rd_wg=jDAwK
		&pd_rd_i=B0985VND1G
	*/
	reqUrl := `/gp/item-dispatch/ref=pd_day0fbt_crt_atc_a_3/` + t.Account.Sid + `?pd_rd_w=` + utils.RandStr(5) + `&pf_rd_p=` + uuid.NewString() + `&pf_rd_r=` + lastRid + `&pd_rd_r=` + uuid.NewString() + `&pd_rd_wg=` + utils.RandStr(5) + `&pd_rd_i=` + t.Sku

	headers := [][]string{
		{"accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"},
		{"content-type", "application/x-www-form-urlencoded"},
		{"sec-fetch-mode", "navigate"},
		{"sec-fetch-site", "same-origin"},
		{"sec-fetch-user", "?1"},
		{"sec-fetch-dest", "document"},
		{"referer", amzn + `/gp/product/` + t.Sku + `/ref=` + getRandReferer()},
		{"upgrade-insecure-requests", "1"},
	}

	data := [][]string{
		{"session-id", t.Account.Sid},
		{"CSRF", t.Account.BuyboxCsrf},
		// {"discoveredAsins.2", "B08J5F3G18"},
		// {"discoveredAsins.3", "B08W8DGK3X"},
		// {"submit.addToCart", "Submit+Query"},
		// {"submit.buy-now", "Submit"},
		{"buyNow", "1"},
		{"offeringID.1", t.OfferId},
	}

	nreq := &nhttp.NhttpReq{
		Url:        reqUrl,
		Method:     "POST",
		Headers:    headers,
		Data:       data,
		DecodeBody: true,
	}
	resp, err := t.Client.DoReq(*nreq)
	return t.getAtcResult(resp, method, err)
}
