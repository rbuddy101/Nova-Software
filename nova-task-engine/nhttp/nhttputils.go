package nhttp

import (
	"encoding/json"
	"log"
	"nova-task-engine/structs"
	"nova-task-engine/utils"
	"strconv"
	"strings"
)

func getDefaultHeaders(domain string, ua structs.UserAgent) [][]string {
	headers := [][]string{
		{"accept", "*/*"},
		{"accept-language", "en-US,en;q=0.9"},
		{"accept-encoding", "gzip, deflate, br"},
		{"user-agent", ua.UserAgent},
	}

	randHeaderAdd(&headers, [][]string{{"rtt", strconv.Itoa(utils.RandInt(5, 50))}})
	randHeaderAdd(&headers, [][]string{{"ect", strconv.Itoa(utils.RandInt(3, 5)) + "g"}})
	randHeaderAdd(&headers, [][]string{{"downlink", strconv.Itoa(utils.RandInt(10, 125))}})

	if utils.RandInt(0, 1) == 0 {
		headers = append(headers, [][]string{{"dnt", "1"}}...)
	}

	browVer := utils.GetUaVer(ua.UserAgent)
	if browVer == "" {
		browVer = strconv.Itoa(utils.RandInt(90, 103))
	}
	chromVer := browVer

	// browVer := strconv.Itoa(utils.RandInt(90, 100))
	// chromVer := strconv.Itoa(utils.RandInt(90, 100))

	// ua_edge := `" Not A;Brand";v="99", "Chromium";v="` + chromVer + `", "Microsoft Edge";v="` + browVer + `"`
	ua_chrome := `" Not A;Brand";v="99", "Chromium";v="` + chromVer + `", "Google Chrome";v="` + browVer + `"`
	// ua_firefox := `" Not A;Brand";v="99", "Chromium";v="` + chromVer + `", "FireFox";v="` + browVer + `"` //todo: check versions
	// ua_safari := `"Safari";v="` + browVer + `", "Chromium";v="` + chromVer + `", " Not A;Brand";v="99"`
	// ua_opera := `"Opera";v="` + browVer + `", "Chromium";v="` + chromVer + `", " Not A;Brand";v="99"`

	// if strings.Contains(ua.UserAgent, "Edg/") {
	// 	headers = append(headers, [][]string{{"sec-ch-ua", ua_edge}}...)
	// } else if strings.Contains(ua.UserAgent, "Gecko/") {
	// 	headers = append(headers, [][]string{{"sec-ch-ua", ua_firefox}}...)
	// } else if strings.Contains(ua.UserAgent, "AppleWebKit") {
	// 	headers = append(headers, [][]string{{"sec-ch-ua", ua_safari}}...)
	// } else if strings.Contains(ua.UserAgent, "OPR") || strings.Contains(ua.UserAgent, "Opera") {
	// 	headers = append(headers, [][]string{{"sec-ch-ua", ua_opera}}...)
	// } else {
	headers = append(headers, [][]string{{"sec-ch-ua", ua_chrome}}...)
	// }

	if ua.DeviceCategory == "mobile" || ua.DeviceCategory == "tablet" {

		headers = append(headers, [][]string{{"sec-ch-ua-mobile", "?1"}}...)
		randHeaderAdd(&headers, [][]string{{"sec-ch-ua-arch", `"arm"`}})

		switch strings.ToLower(ua.Platform) {
		case "iphone", "ipad":
			randHeaderAdd(&headers, [][]string{{"sec-ch-ua-platform", `"iOS"`}})
		case "android":
			randHeaderAdd(&headers, [][]string{{"sec-ch-ua-platform", `"Android"`}})
		}

	} else { //confirm this truly means desktop
		// platforms := []string{
		// 	"Windows",
		// 	"MacOS",
		// 	"Android",
		// 	"Linux",
		// 	"Chrome OS",
		// 	"iOS",
		// }
		// archs := []string{
		// 	"arm",
		// 	"x86_64",
		// }
		// randomPlatform := rand.Intn(len(platforms))
		// platform := strconv.Quote(platforms[randomPlatform])
		// randomArch := rand.Intn(len(archs))
		// arch := strconv.Quote(archs[randomArch])

		headers = append(headers, [][]string{{"sec-ch-ua-mobile", "?0"}}...)

		// randHeaderAdd(&headers, [][]string{{"sec-ch-ua-platform", platform}})
		// randHeaderAdd(&headers, [][]string{{"sec-ch-ua-arch", arch}})
	}

	randHeaderAdd(&headers, [][]string{{"sec-ch-viewport-height", strconv.Itoa(ua.ViewportHeight)}})
	randHeaderAdd(&headers, [][]string{{"sec-ch-viewport-width", strconv.Itoa(ua.ViewportWidth)}})
	randHeaderAdd(&headers, [][]string{{"sec-ch-dpr", "2"}})
	randHeaderAdd(&headers, [][]string{{"sec-gpc", "1"}})
	return headers
}
func randHeaderAdd(headers *[][]string, newHeaders [][]string) {
	ran := utils.RandInt(0, 3)
	if ran == 0 {
		*headers = append(*headers, newHeaders...)
	}
}
func orderHeaders(headers [][]string) string {
	headerMap := make(map[string]string)
	headerOrder := []string{}

	// Add ordered headers
	for _, mKey := range masterheaderorder {
		for k := range headers {
			key := strings.ToLower(headers[k][0])
			val := headers[k][1]
			if mKey == key {
				headerMap[key] = val
				headers = append(headers[:k], headers[k+1:]...)
				headerOrder = append(headerOrder, key)
				break
			}
		}
	}
	// Add additional headers without order specificity
	// ? randomize order of these??
	for k := range headers {
		key := strings.ToLower(headers[k][0])
		val := headers[k][1]
		headerMap[key] = val
		headerOrder = append(headerOrder, key)
	}
	orderedHeaders := [][]string{}
	for k := range headerOrder {
		key := headerOrder[k]
		orderedHeaders = append(orderedHeaders, []string{key, headerMap[key]})
	}

	headerBytes, err := json.Marshal(orderedHeaders)
	if err != nil {
		log.Println("Error marshalling header order: ", err)
		return ""
	}
	return string(headerBytes)
}

// todo: add more to this and verify the shit is right
var masterheaderorder = []string{
	// "host",
	// "connection",
	// "cache-control",
	// "device-memory",
	// "viewport-width",
	"rtt",
	"downlink",
	"ect",
	"sec-ch-ua",
	"sec-ch-ua-mobile",
	// "sec-ch-ua-full-version",
	"sec-ch-ua-arch",
	"sec-ch-ua-platform",
	"sec-ch-ua-platform-version",
	"sec-ch-ua-model",
	"upgrade-insecure-requests",
	"user-agent",
	"accept",
	"sec-fetch-site",
	"sec-fetch-mode",
	"sec-fetch-user",
	"sec-fetch-dest",
	"referer",
	"accept-encoding",
	"accept-language",
	"cookie",
}

var masterheaderorder100 = []string{
	// method, authority, scheme, path

	//content-length
	"pragma",
	"cache-control",
	"device-memory",
	"sec-ch-device-memory",
	"dpr",
	"sec-ch-dpr",
	// height?
	"viewport-width",
	"sec-ch-viewport-width",
	"rtt",
	"downlink",
	"ect",
	"sec-ch-ua",
	"sec-ch-ua-mobile",
	"sec-ch-ua-arch",
	"sec-ch-ua-platform",
	// "sec-ch-ua-platform-version",
	"sec-ch-ua-model",
	"upgrade-insecure-requests",

	//content-type?
	"user-agent",
	"accept",
	//x-requested-with
	"dnt",
	//origin
	"sec-fetch-site",
	"sec-fetch-mode",
	"sec-fetch-user",
	"sec-fetch-dest",
	"referer",
	"accept-encoding",
	"accept-language",
	"cookie",
}
