package aycd

import (
	"log"
	"os"
	"time"

	"gitlab.com/aycd-inc/autosolve-clients-v3/autosolve-client-go/autosolve"
)

type listenerImpl struct {
	autosolve.Listener

	service *AutoSolveService
}

var Service *AutoSolveService

func (l *listenerImpl) OnStatusChanged(status autosolve.Status) {
	log.Printf("Status changed: %v\n", status)
}

func (l *listenerImpl) OnError(err error) {
	log.Printf("Error: %v\n", err)
}

func (l *listenerImpl) OnTokenResponse(tokenResponse *autosolve.CaptchaTokenResponse) {
	log.Printf("Token response: %v\n", tokenResponse)
	solveResponse := &CaptchaSolveResponse{
		Cancelled: false,
		Response:  tokenResponse,
	}
	respChan := l.service.responseMap[tokenResponse.TaskId]
	if respChan != nil {
		respChan <- solveResponse
	}
}

func (l *listenerImpl) OnTokenCancelResponse(cancelResponse *autosolve.CaptchaTokenCancelResponse) {
	log.Printf("Token cancel response: %v\n", cancelResponse)
	solveResponse := &CaptchaSolveResponse{
		Cancelled: true,
		Response:  cancelResponse,
	}
	for _, request := range cancelResponse.Requests {
		respChan := l.service.responseMap[request.TaskId]
		if respChan != nil {
			respChan <- solveResponse
		}
	}
}

type CaptchaSolveResponse struct {
	Cancelled bool
	Timeout   bool
	Response  autosolve.CaptchaResponse
}

func (r *CaptchaSolveResponse) SolveResponse() *autosolve.CaptchaTokenResponse {
	return r.Response.(*autosolve.CaptchaTokenResponse)
}

func (r *CaptchaSolveResponse) CancelResponse() *autosolve.CaptchaTokenCancelResponse {
	return r.Response.(*autosolve.CaptchaTokenCancelResponse)
}

type AutoSolveService struct {
	listener    *listenerImpl
	session     autosolve.Session
	responseMap map[string]chan *CaptchaSolveResponse
}

func NewAutoSolveService(clientId string) *AutoSolveService {
	autosolve.Init(clientId)
	service := &AutoSolveService{
		responseMap: make(map[string]chan *CaptchaSolveResponse),
	}
	service.listener = &listenerImpl{
		service: service,
	}
	return service
}

func (s *AutoSolveService) Connect(apiKey string) error {
	session, err := autosolve.GetSession(apiKey)
	if err != nil {
		return err
	}
	s.session = session
	s.session.SetListener(s.listener)
	return s.session.Open()
}

func (s *AutoSolveService) Close() error {
	if s.session != nil {
		return s.session.Close()
	}
	return nil
}

func (s *AutoSolveService) Solve(tokenRequest *autosolve.CaptchaTokenRequest) (*CaptchaSolveResponse, error) {
	if s.session == nil {
		return nil, autosolve.InvalidSessionError
	}
	channel := make(chan *CaptchaSolveResponse)
	s.responseMap[tokenRequest.TaskId] = channel
	s.session.Send(tokenRequest)
	return <-channel, nil
}

func (s *AutoSolveService) SolveWithTimeout(tokenRequest *autosolve.CaptchaTokenRequest, timeout time.Duration) (*CaptchaSolveResponse, error) {
	if s.session == nil {
		return nil, autosolve.InvalidSessionError
	}
	channel := make(chan *CaptchaSolveResponse)
	s.responseMap[tokenRequest.TaskId] = channel
	s.session.Send(tokenRequest)
	select {
	case msg := <-channel:
		return msg, nil
	case <-time.After(timeout):
		return &CaptchaSolveResponse{
			Cancelled: false,
			Timeout:   true,
			Response:  nil,
		}, nil
	}
}

func (service *AutoSolveService) HcapCheckboxSolve(site, string, siteKey string, taskId string, proxy string, ua string) string {

	var message = &autosolve.CaptchaTokenRequest{
		TaskId:  taskId,
		Url:     site,
		SiteKey: siteKey,
		Version: autosolve.HCaptchaCheckbox,
	}
	if proxy != "local" && proxy != "Local IP" && proxy != "LocalIp" {
		message = &autosolve.CaptchaTokenRequest{
			TaskId:        taskId,
			Url:           site,
			SiteKey:       siteKey,
			Version:       autosolve.HCaptchaCheckbox,
			Proxy:         proxy,
			ProxyRequired: true,
			UserAgent:     ua,
		}
	}
	solveResponse, err := service.Solve(message)
	if err != nil {
		log.Printf("Solve error")

	}
	if solveResponse.Cancelled {
		log.Printf("Cancelled")
		return "cancelled"
	} else if solveResponse.Timeout {
		log.Printf("Timed Out")
		return "timeout"
	} else {
		log.Printf("Token: %v", solveResponse.SolveResponse().Token)
		return solveResponse.SolveResponse().Token

	}

}
func (service *AutoSolveService) HcapInvisibleSolve(site string, siteKey string, taskId string, proxy string, ua string) string {
	log.Println("Hcap Invisible Solve for site: ", site)
	var message = &autosolve.CaptchaTokenRequest{
		TaskId:  taskId,
		Url:     site,
		SiteKey: siteKey,
		Version: autosolve.HCaptchaInvisible,
	}
	solveResponse, err := service.Solve(message)
	if err != nil {
		log.Printf("hcap Solve error")
	}
	if solveResponse.Cancelled {
		log.Printf("Cancelled")
		return "cancelled"
	} else if solveResponse.Timeout {
		log.Printf("Timed Out")
		return "timeout"
	} else {
		log.Println("Autosolve Hcap Invis Token: ", solveResponse.SolveResponse().Token)
		return solveResponse.SolveResponse().Token

	}

}

func Init() {
	clientId := os.Getenv("AUTOSOLVE_CLIENT_ID")
	apiKey := os.Getenv("AUTOSOLVE_API_KEY")
	if clientId == "" || apiKey == "" {
		log.Println("Autosolve credentials not configured; skipping init")
		return
	}
	Service = NewAutoSolveService(clientId)
	err := Service.Connect(apiKey)
	if err != nil {
		log.Fatal(err)
	}
	// err = service.Close()
	// if err != nil {
	// 	log.Fatal(err)
	// }
	log.Println("Autosolve Started!")
}
