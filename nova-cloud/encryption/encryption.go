package encryption

import (
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"crypto/x509"
	"encoding/base64"
	"encoding/pem"
	"errors"
	"log"
	"os"
)

var publicKey *rsa.PublicKey
var privateKey *rsa.PrivateKey

func Init() {
	//todo: remove public key
	pubkey, err := os.ReadFile("public.pem")
	if err != nil {
		log.Fatal(err)
	}
	publicKey, err = parsePublicKey(pubkey)
	if err != nil {
		log.Fatal(err)
	}
	privKey := os.Getenv("RSA_PRIVATE_KEY")
	privateKey, err = parsePrivateKey(privKey)
	if err != nil {
		log.Fatal(err)
	}
}
func Encrypt(data string) (string, error) {
	if publicKey == nil {
		return "", errors.New("public key is not initialized")
	}
	encryptedBytes, err := rsa.EncryptOAEP(
		sha256.New(),
		rand.Reader,
		publicKey,
		[]byte(data),
		nil)
	if err != nil {
		return "", err
	}
	return base64.StdEncoding.EncodeToString(encryptedBytes), nil
}
func Decrypt(data string) (string, error) {
	if privateKey == nil {
		return "", errors.New("private key is not initialized")
	}
	encryptedBytes, err := base64.StdEncoding.DecodeString(data)
	if err != nil {
		return "", err
	}
	decryptedBytes, err := privateKey.Decrypt(nil, encryptedBytes, &rsa.OAEPOptions{Hash: crypto.SHA256})
	if err != nil {
		return "", err
	}
	return string(decryptedBytes), nil
}
func parsePublicKey(pubPEM []byte) (*rsa.PublicKey, error) {
	block, _ := pem.Decode(pubPEM)
	if block == nil {
		return nil, errors.New("failed to parse PEM block containing the key")
	}

	pub, err := x509.ParsePKIXPublicKey(block.Bytes)
	if err != nil {
		return nil, err
	}

	switch pub := pub.(type) {
	case *rsa.PublicKey:
		return pub, nil
	default:
		break // fall through
	}
	return nil, errors.New("Key type is not RSA")
}
func parsePrivateKey(privPEM string) (*rsa.PrivateKey, error) {

	privKey, err := base64.StdEncoding.DecodeString(privPEM)
	if err != nil {
		return nil, err
	}
	block, _ := pem.Decode(privKey)
	if block == nil {
		return nil, errors.New("failed to parse PEM block containing the key")
	}

	priv, err := x509.ParsePKCS1PrivateKey(block.Bytes)
	if err != nil {
		return nil, err
	}

	return priv, nil
}

// func Setup() {
// 	// generate key
// 	privatekey, err := rsa.GenerateKey(rand.Reader, 2048)
// 	if err != nil {
// 		fmt.Printf("Cannot generate RSA key\n")
// 		os.Exit(1)
// 	}
// 	publickey := &privatekey.PublicKey

// 	// dump private key to file
// 	var privateKeyBytes []byte = x509.MarshalPKCS1PrivateKey(privatekey)
// 	privateKeyBlock := &pem.Block{
// 		Type:  "RSA PRIVATE KEY",
// 		Bytes: privateKeyBytes,
// 	}
// 	privatePem, err := os.Create("private.pem")
// 	if err != nil {
// 		fmt.Printf("error when create private.pem: %s \n", err)
// 		os.Exit(1)
// 	}
// 	err = pem.Encode(privatePem, privateKeyBlock)
// 	if err != nil {
// 		fmt.Printf("error when encode private pem: %s \n", err)
// 		os.Exit(1)
// 	}

// 	// dump public key to file
// 	publicKeyBytes, err := x509.MarshalPKIXPublicKey(publickey)
// 	if err != nil {
// 		fmt.Printf("error when dumping publickey: %s \n", err)
// 		os.Exit(1)
// 	}
// 	publicKeyBlock := &pem.Block{
// 		Type:  "PUBLIC KEY",
// 		Bytes: publicKeyBytes,
// 	}
// 	publicPem, err := os.Create("public.pem")
// 	if err != nil {
// 		fmt.Printf("error when create public.pem: %s \n", err)
// 		os.Exit(1)
// 	}
// 	err = pem.Encode(publicPem, publicKeyBlock)
// 	if err != nil {
// 		fmt.Printf("error when encode public pem: %s \n", err)
// 		os.Exit(1)
// 	}
// }
