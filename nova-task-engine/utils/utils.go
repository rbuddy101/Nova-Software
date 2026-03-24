package utils

import (
	"bufio"
	"encoding/json"
	"io/ioutil"
	"log"
	"math/rand"
	"net/url"
	"nova-task-engine/structs"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"
)

var ProxyCount int
var Proxies []string
var userAgentsAll []structs.UserAgent
var userAgentsMobile []structs.UserAgent
var userAgentsDesktop []structs.UserAgent
var regUaVer = regexp.MustCompile(`Chrome\/(9\d{1}|1(\d){2})`)

func GetProxy() string {
	return Proxies[RandInt(0, len(Proxies)-1)]
}
func GetProxyI(i int) string {
	return Proxies[i]
}
func LoadUserAgents() {
	userAgentsAll, userAgentsMobile, userAgentsDesktop = getUserAgents()
}
func RandUA() structs.UserAgent {
	return RandUADesktop()
	// return userAgentsAll[RandInt(0, len(userAgentsAll)-1)]
}
func RandUAMobile() structs.UserAgent {
	return userAgentsMobile[RandInt(0, len(userAgentsMobile)-1)]
}
func RandUADesktop() structs.UserAgent {
	return userAgentsDesktop[RandInt(0, len(userAgentsDesktop)-1)]
}
func getUserAgents() ([]structs.UserAgent, []structs.UserAgent, []structs.UserAgent) {
	file := "./useragents.json"
	jsonFile, err := os.Open(file)
	if err != nil {
		log.Println(err)
	}
	defer jsonFile.Close()

	byteValue, _ := ioutil.ReadAll(jsonFile)

	var uaAll []structs.UserAgent
	var uaMobile []structs.UserAgent
	var uaDesktop []structs.UserAgent
	json.Unmarshal([]byte(byteValue), &uaAll)

	for _, ua := range uaAll {
		if GetUaVer(ua.UserAgent) == "" || ua.Vendor != "Google Inc." {
			continue
		}
		if ua.DeviceCategory == "mobile" {
			uaMobile = append(uaMobile, ua)
		} else if ua.DeviceCategory == "desktop" {
			uaDesktop = append(uaDesktop, ua)
		}
	}
	return uaAll, uaMobile, uaDesktop
}
func GetUaVer(body string) string {
	m := regUaVer.FindStringSubmatch(body)
	if len(m) > 1 {
		return m[1]
	}
	return ""
}
func Delay(ms int) {
	time.Sleep(time.Duration(ms) * time.Millisecond)
}
func DelayR(ms int, ms2 int) {
	time.Sleep(time.Duration(RandInt(ms, ms2)) * time.Millisecond)
}
func RandInt(min int, max int) int {
	val := max - min + 1
	if val <= 0 {
		val = 1
	}
	return rand.Intn(val) + min
}

var letterRunes = []rune("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789")

func RandStr(n int) string {
	b := make([]rune, n)
	for i := range b {
		b[i] = letterRunes[rand.Intn(len(letterRunes))]
	}
	return string(b)
}
func ParseNum(str string) float32 {
	str = strings.TrimSpace(str)
	str = strings.Replace(str, ",", "", -1)
	str = strings.Replace(str, "$", "", -1)
	s, err := strconv.ParseFloat(str, 32)
	if err != nil {
		return 0
	}
	return float32(s)
}
func GetHtmlVal(body string, name string) string {
	exp1, err := regexp.Compile(name + `"(\s+)value="(.*?)"`)
	val1 := exp1.FindStringSubmatch(body)
	if err == nil && len(val1) > 0 {
		return strings.TrimSpace(val1[2])
	}
	exp2, err := regexp.Compile(`value="(.*?)"(\s+)id="` + name + `"`)
	val2 := exp2.FindStringSubmatch(body)
	if err == nil && len(val2) > 0 {
		return strings.TrimSpace(val2[1])
	}
	exp3, err := regexp.Compile(name + `'(\s+)value='(.*?)'`)
	val3 := exp3.FindStringSubmatch(body)
	if err == nil && len(val3) > 0 {
		return strings.TrimSpace(val3[2])
	}
	exp4, err := regexp.Compile(name + `"(.*?)value="(.*?)"`)
	val4 := exp4.FindStringSubmatch(body)
	if err == nil && len(val4) > 0 {
		return strings.TrimSpace(val4[2])
	}
	return ""
}
func Between(str string, startS string, endS string) (result string, found bool) {
	s := strings.Index(str, startS)
	if s == -1 {
		return "", false
	}
	newS := str[s+len(startS):]
	e := strings.Index(newS, endS)
	if e == -1 {
		return "", false
	}
	result = newS[:e]
	return result, true
}
func LoadProxies() {
	f, err := os.OpenFile("proxies.txt", os.O_RDONLY, os.ModePerm)
	if err != nil {
		log.Fatalf("open file error: %v", err)
		return
	}
	defer f.Close()

	sc := bufio.NewScanner(f)
	i := 0
	for sc.Scan() {
		proxy := sc.Text()
		if proxy != "" {
			proxy = FormatProxy(sc.Text())
			if proxy != "" {
				Proxies = append(Proxies, proxy)
				i++
			}
		}
	}
	if err := sc.Err(); err != nil {
		log.Fatalf("scan file error: %v", err)
	}
	rand.Shuffle(len(Proxies), func(i, j int) { Proxies[i], Proxies[j] = Proxies[j], Proxies[i] })
	ProxyCount = len(Proxies)
}
func FormatProxy(proxy string) string {
	proxyArr := strings.Split(proxy, ":")
	if len(proxyArr) == 2 {
		return strings.Replace(`http://`+proxyArr[0]+`:`+proxyArr[1], "\n", "", -1)
	}
	return strings.Replace(`http://`+proxyArr[2]+`:`+proxyArr[3]+`@`+proxyArr[0]+`:`+proxyArr[1], "\n", "", -1)
}
func DateNow() string {
	// returns string of time in Date.Now() format
	return strconv.Itoa(int(time.Now().UTC().UnixNano() / 1e6))
}
func EncodeURIComponent(val string) string {
	r := url.QueryEscape(val)
	r = strings.Replace(r, "=", "%3D", -1)
	r = strings.Replace(r, "/", "%2", -1)
	return r
}
func Float32ToString(val float32) string {
	return strconv.FormatFloat(float64(val), 'f', -1, 32)
}
func AceDropUnix() int {
	t := int(time.Date(time.Now().Year(), time.Now().Month(), time.Now().Day(), 16, 30, 0, 0, time.UTC).Unix())
	return t
}
func ContainsInt(i []int64, in int64) bool {
	for _, v := range i {
		if v == in {
			return true
		}
	}

	return false
}
func CheckClub(name string, price float64) bool {
	// make lowercase
	name = strings.ToLower(name)

	// if price 6000 or above always buy
	if price >= 6000 {
		return true
	}
	// buy all "Timeless", "009", "Rat"
	if strings.Contains(name, "timeless") || strings.Contains(name, "009") || strings.Contains(name, "rat") || strings.Contains(name, "girl") {
		return true
	}

	// for phantoms, $3000 (no 2500s) and any .5s, only get the black 7.5, theres a new 7.5 and nobody wants the old one (need to see if we can differentiate)
	if strings.Contains(name, "phantom") {
		if strings.Contains(name, "5.5") {
			return true
		}
		if strings.Contains(name, "7.2") {
			return true
		}
		// Make sure it's 3k or over
		if price < 3000 {
			return false
		}
		// Buy all black ones
		if strings.Contains(name, "black") {
			return true
			// Make sure it's a .5 and not a 7.5 (Black 7.5s will be purchased above)
		} else if !strings.Contains(name, "7.5") && strings.Contains(name, ".5") {
			return true
			// Must not be qualified, return false
		} else {
			return false
		}
	}
	// If any of these are in the name, dont buy it
	if strings.Contains(name, "golo") || strings.Contains(name, "tcb") || strings.Contains(name, "flowback") || strings.Contains(name, "craftsman") || strings.Contains(name, "buttonback") || strings.Contains(name, "del mar") || strings.Contains(name, "laguna") || strings.Contains(name, "fastback") {
		return false
	}

	// Didn't get filtered out, must be good
	return true
}
