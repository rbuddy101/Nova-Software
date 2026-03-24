package nhttp

import (
	"encoding/json"
	"errors"
	"log"
	"net/url"
	"nova-cloud/utils"
	"os/exec"
	"runtime"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/valyala/gorpc"
)

var clientMap = make(map[string]string)

var amz = "https://www.amazon.com"

var Instances []*ProteusInstance

var USE_LOCAL_PROXY = false //TODO: DISABLE

type ProteusInstance struct {
	Index       int
	Initialized bool
	Middleware  *ProteusMiddleware
	Clients     []string
	Proxies     []string
	Port        string
	Local       bool
}

func (p *ProteusInstance) Init(local bool, port int) bool {

	p.Local = local
	p.Port = strconv.Itoa(port)
	if !p.initHelper() {
		return false
	}
	utils.Delay(150)
	p.Middleware = newProteusMiddleware("localhost:" + p.Port)

	if !p.initClients() {
		return false
	}

	p.Initialized = true
	return true
}

func (c NhttpClient) DoReq(r NhttpReq) (NhttpResp, error) {
	defer func() {
		if r := recover(); r != nil {
			log.Println("Recovered Message Error:", r)
		}
	}()

	p := Instances[utils.RandInt(0, len(Instances)-1)]
	if !p.Initialized {
		return NhttpResp{}, errors.New("proteus not initialized")
	}

	rpcData := ""
	if strings.Index(r.Url, "https://") == -1 {
		r.Url = amz + r.Url
	}
	data := url.Values{}
	cId := c.Id

	if cId == "" {
		if r.Client == "" {
			cId = p.Clients[utils.RandInt(0, len(p.Clients)-1)]
		} else {
			cId = r.Client
		}
	}

	if p.Local || USE_LOCAL_PROXY {
		cId = "localproxy"
	}

	ua := r.UserAgent
	if ua.UserAgent == "" {
		if r.Mobile {
			ua = utils.RandUAMobile()
		} else {
			ua = utils.RandUA()
		}
	}

	dUrl, err := url.Parse(r.Url)
	if err != nil {
		return NhttpResp{}, err
	}

	allHeaders := [][]string{}
	allHeaders = append(allHeaders, getDefaultHeaders(dUrl.Host, ua)...)
	for h := range r.Headers {
		found := false
		for d := range allHeaders {
			if r.Headers[h][0] == allHeaders[d][0] {
				allHeaders[d][1] = r.Headers[h][1]
				found = true
				break
			}
		}
		if !found {
			allHeaders = append(allHeaders, r.Headers[h])
		}
	}
	if c.Jar.Cookies != nil && len(c.Jar.Cookies) > 0 {
		cookies := c.Jar.GetCookies()
		allHeaders = append(allHeaders, []string{"cookie", cookies})
	}

	jsonHeaders := orderHeaders(allHeaders)

	for k := range r.Data {
		data.Add(r.Data[k][0], r.Data[k][1])
	}

	rpcData = `{
		"id":"` + cId + `",
		"url":"` + r.Url + `",
		"type":"preset",
		"preset": "random",
		"pseudoHeaderOrder":["method", "authority", "scheme", "path"],
		"HTTP2Config": {
			"http2Settings": [
				{"ID": "HEADER_TABLE_SIZE", "Value": 65536},
				{"ID": "MAX_CONCURRENT_STREAMS", "Value": 1000},
				{"ID": "INITIAL_WINDOW_SIZE", "Value": 6291456},
				{"ID": "MAX_HEADER_LIST_SIZE", "Value": 262144}
			]
		},
		"headers":` + jsonHeaders

	if r.JSON != "" || len(r.Data) > 0 {
		rpcData += `,"method":"POST"`
	} else if r.Method != "" {
		rpcData += `,"method":"` + r.Method + `"`
	} else {
		rpcData += `,"method":"GET"`
	}
	if r.JSON != "" {
		rpcData += `,"body":"` + r.JSON + `"`
	} else if len(r.Data) > 0 {
		rpcData += `,"body":"` + data.Encode() + `"`
	}
	if r.FollowRedirects {
		rpcData += `,"followRedirects":true`
	}
	rpcData += `}`

	res, err := p.Middleware.RPCCall(IPCRequest{
		Type: "request",
		Data: rpcData,
	})
	resp := &NhttpResp{}
	if err != nil {
		return *resp, err
	}
	if res == "" {
		log.Println("res is empty RPC")
		return *resp, errors.New("res is empty RPC")
	}
	err = json.Unmarshal([]byte(res), resp)
	if err != nil {
		log.Println("from rpc", res, "err", err.Error(), "url", r.Url)
		return *resp, err
	}
	c.processCookies(resp)
	return *resp, nil
}

func GetClientFromIP(ip string) string {
	client := clientMap[utils.FormatProxy(ip)]
	if client != "" {
		return client
	}
	return ""
}
func (p *ProteusInstance) GetRandomClient() string {
	if !p.Initialized {
		return ""
	}
	return p.Clients[utils.RandInt(0, len(p.Clients)-1)]
}

func (p *ProteusInstance) initHelper() bool {
	var bin string
	os := runtime.GOOS
	if os == "windows" {
		bin = "./bin/proteus" + p.Port + ".exe"
	} else if os == "linux" {
		bin = "./bin/proteus" + p.Port
	}
	proc := exec.Command(bin)
	err := proc.Start()
	if err != nil {
		log.Println(err.Error())
		return false
	}
	return true
}
func (p *ProteusInstance) initClients() bool {
	for i := 0; i < len(p.Proxies); i++ {
		id, proxy, err := p.newClient(p.Proxies[i])
		if err != nil {
			log.Println(err.Error())
			continue
		}
		p.Clients = append(p.Clients, id)
		clientMap[proxy] = id
	}
	if p.Local {
		err := p.localClient()
		p.Clients = append(p.Clients, "localproxy") // add local proxy
		if err != nil {
			log.Println(err.Error())
			return false
		}
	}
	return len(p.Clients) >= len(p.Proxies)
}
func (p *ProteusInstance) localClient() error {
	res, err := p.Middleware.RPCCall(IPCRequest{
		Type: "initClient",
		Data: `{
			"type":"preset",
			"preset":"random",
			"id":"localproxy",
			"pseudoHeaderOrder": ["method", "authority", "scheme", "path"],
			"HTTP2Config": {
				"http2Settings": [
					{"ID": "HEADER_TABLE_SIZE", "Value": 65536},
					{"ID": "MAX_CONCURRENT_STREAMS", "Value": 1000},
					{"ID": "INITIAL_WINDOW_SIZE", "Value": 6291456},
					{"ID": "MAX_HEADER_LIST_SIZE", "Value": 262144}
				]
			},
			"timeout": 5000,
			"proxy":"http://localhost:8888"
		}`,
	})
	if err != nil {
		return err
	}
	clientInitRes := &ClientInitResponse{}
	err = json.Unmarshal([]byte(res), clientInitRes)

	if err != nil {
		return err
	}

	if !clientInitRes.Success {
		return errors.New("error initalizing client: " + clientInitRes.Error)
	}
	return nil
}
func (p *ProteusInstance) newClient(proxy string) (string, string, error) {
	id := uuid.NewString()
	res, err := p.Middleware.RPCCall(IPCRequest{
		Type: "initClient",
		Data: `{
			"type":"preset",
			"preset":"random",
			"id":"` + id + `",
			"pseudoHeaderOrder":["method", "authority", "scheme", "path"],
			"HTTP2Config": {
				"http2Settings": [
					{"ID": "HEADER_TABLE_SIZE", "Value": 65536},
					{"ID": "MAX_CONCURRENT_STREAMS", "Value": 1000},
					{"ID": "INITIAL_WINDOW_SIZE", "Value": 6291456},
					{"ID": "MAX_HEADER_LIST_SIZE", "Value": 262144}
				]
			},
			"timeout": 8000,
			"proxy":"` + proxy + `"
		}`,
	})
	if err != nil {
		return "", "", err
	}
	clientInitRes := &ClientInitResponse{}
	err = json.Unmarshal([]byte(res), clientInitRes)

	if err != nil {
		return "", "", err
	}

	if !clientInitRes.Success {
		return "", "", errors.New("error initalizing client: " + clientInitRes.Error)
	}
	return id, proxy, nil
}

func newProteusMiddleware(addr string) *ProteusMiddleware {
	gorpc.RegisterType([2]string{})

	middleware := &ProteusMiddleware{
		rpcClient: &gorpc.Client{
			Addr:            addr, // TCP address of the server.
			RequestTimeout:  30 * time.Second,
			PendingRequests: 15 * 1024,
		},
	}

	middleware.rpcClient.Start()

	return middleware
}
func (p *ProteusMiddleware) RPCCall(ipcRequest IPCRequest) (string, error) {

	defer func() {
		if r := recover(); r != nil {
			log.Println("Recovered Message Error:", r)
		}
	}()

	res, err := p.rpcClient.Call([2]string{ipcRequest.Type, ipcRequest.Data})

	if err != nil {
		return "", nil
	}

	return res.(string), nil
}
