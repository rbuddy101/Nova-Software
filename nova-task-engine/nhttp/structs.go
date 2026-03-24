package nhttp

import (
	"nova-task-engine/structs"
	"strings"

	"github.com/valyala/gorpc"
)

type ProteusMiddleware struct {
	rpcClient *gorpc.Client
}
type IPCRequest struct {
	Type string
	Data string
}
type ClientInitResponse struct {
	Success bool
	Error   string
}
type NhttpReq struct {
	Client          string
	UserAgent       structs.UserAgent
	FollowRedirects bool
	Mobile          bool
	Method          string
	Url             string
	Headers         [][]string
	Data            [][]string
	JSON            string
	Randomize       bool
	DecodeBody      bool
	AdvancedUA      bool
}
type NhttpResp struct {
	Status  int
	Body    string
	Headers map[string][]string
	Cookies string
}
type NhttpClient struct {
	Id        string     `json:"id"`
	PInstance int        `json:"pInstance"`
	Jar       *CookieJar `json:"jar"`
}

func (resp *NhttpResp) Location() string {
	if resp.Headers["Location"] != nil {
		return resp.Headers["Location"][0]
	}
	return ""
}
func (resp *NhttpResp) GetHeader(name string) string {
	if resp.Headers[name] != nil {
		return resp.Headers[name][0]
	}
	nameLower := strings.ToLower(name)
	if resp.Headers[nameLower] != nil {
		return resp.Headers[nameLower][0]
	}
	return ""
}
