package main

import (
	"log"
	db "nova-cloud/database"
)

func Test() {
	// Example cookie strings and account identifiers were redacted during open-source cleanup.

	// test := amazon.TestSession(cook)
	// log.Println(test)
	// return
	// encryption.Setup()
	// enc, _ := encryption.Encrypt("roachman69*")
	// log.Println(enc)
	// log.Println(encryption.Decrypt(enc))
	// return
	// AllItems["B01EBAOO6A"] = structs.NovaItem{
	// 	Sku:     "B01EBAOO6A",
	// 	Name:    "pens",
	// 	Img:     "",
	// 	Offerid: "34BQNWhGnSNTt6xUZRrlfEac25jMpMjJU4eXAI30PcLUuT23C6Q%2FgEG6nLFbd5OBs1T9gFiK%2B1dEq544JPfToI0ydLxRumIwgxlSfsSPXe4qZUuDgVv4mjNTUQYDUg5pARD2fxpvrLDJSj%2BEF1a6cw%3D%3D",
	// }
	// AllItems["B0007L1VLO"] = structs.NovaItem{
	// 	Sku:     "B0007L1VLO",
	// 	Name:    "pens2",
	// 	Img:     "",
	// 	Offerid: "oBLwg8A35nGE%2F%2Bp%2BQaaFyFtC80yASwIp45K3tvDzvZKUi%2BTbpf0AID0UqPlw9hTeu2g%2BL6SXXTkR7TRYUlTykljLq6%2Fp9cIRelkX24Ytn%2Fpt8Hjn6I64SEXxpAcN%2B5B07FnzbCSyMYk%3D",
	// }
	// acc := db.GetAccount("ACCOUNT_ID_REDACTED")
	acc := db.GetAccount("ACCOUNT_ID_REDACTED")

	login := amazonLogin(acc)
	log.Println(login)
	return
	// items := make(map[string]string)
	// for _, item := range acc.Items {
	// 	items[item] = item
	// }
	// acc.Items = []string{}
	// t := amazon.AmazonTask{
	// 	Account: acc,
	// 	Items:   items,
	// }
	// item := AllItems["B0007L1VLO"]

	// t.StartTask(item, item.Offerid, false)
}
