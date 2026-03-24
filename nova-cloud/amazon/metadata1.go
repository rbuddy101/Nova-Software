package amazon

import (
	"errors"
	"io/ioutil"
	"net/http"
	"nova-cloud/structs"
	"os"
	"strconv"
	"strings"

	"github.com/tidwall/gjson"
)

func AmzMd1(email string, password string) (structs.Metadata1Result, error) {
	var result structs.Metadata1Result

	apiKey := os.Getenv("BOTBYPASS_API_KEY")
	client := http.Client{}
	url := `https://botbypass.com/metadata_api?email=` + email + `&passwordLength=` + strconv.Itoa(len(password)) + `&apiKey=` + apiKey + `&location=https://www.amazon.com/ap/signin&referrer=https%3A%2F%2Fwww.amazon.com%2Fap%2Fsignin%3Fopenid.pape.max_auth_age%3D0%26openid.return_to%3Dhttps%253A%252F%252Fwww.amazon.com%252F%253Fref_%253Dnav_custrec_signin%26openid.identity%3Dhttp%253A%252F%252Fspecs.openid.net%252Fauth%252F2.0%252Fidentifier_select%26openid.assoc_handle%3Dusflex%26openid.mode%3Dcheckid_setup%26openid.claimed_id%3Dhttp%253A%252F%252Fspecs.openid.net%252Fauth%252F2.0%252Fidentifier_select%26openid.ns%3Dhttp%253A%252F%252Fspecs.openid.net%252Fauth%252F2.0%26&region=us`

	req, _ := http.NewRequest("POST", url, strings.NewReader(``))
	req.Header.Add("accept", "*/*")
	req.Header.Add("content-type", "application/x-www-form-urlencoded")
	resp, err := client.Do(req)

	if err != nil {
		if resp != nil {
			resp.Body.Close()
		}
		client.CloseIdleConnections()
		req.Close = true
		return result, err
	}

	// * Ensure request closes
	defer resp.Body.Close()
	defer client.CloseIdleConnections()
	req.Close = true

	bodyBytes, err := ioutil.ReadAll(resp.Body)
	if err != nil {
		if resp != nil {
			resp.Body.Close()
		}
		client.CloseIdleConnections()
		req.Close = true
		return result, nil
	}

	results := gjson.GetMany(string(bodyBytes), "metadata1.email", "metadata1.password")
	if len(results) != 2 {
		return result, errors.New("request failed, invalid credentials")
	}
	if results[0].Str == "" || results[1].Str == "" {
		return result, errors.New("request failed, unknown error")
	}
	return structs.Metadata1Result{
		Success:  true,
		Email:    results[0].Str,
		Password: results[1].Str,
	}, nil
}
