package middleware

import (
	"net/http"
	"strings"

	"rapiin-backend/config"
	"rapiin-backend/models"
	"rapiin-backend/utils"

	"github.com/gin-gonic/gin"
)

func AuthRequired() gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "token tidak ditemukan"})
			return
		}

		claims, err := utils.ParseToken(strings.TrimPrefix(header, "Bearer "))
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "token tidak valid atau sudah kedaluwarsa"})
			return
		}

		// Status user dicek ke database di setiap permintaan, supaya blokir langsung
		// berlaku walaupun token lamanya belum kedaluwarsa.
		if claims.Role == utils.RoleUser {
			var user models.User
			if err := config.DB.Select("id_user", "is_aktif").First(&user, claims.ID).Error; err != nil {
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "akun tidak ditemukan"})
				return
			}
			if !user.IsAktif {
				c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "akun diblokir"})
				return
			}
		}

		c.Set("id", claims.ID)
		c.Set("role", claims.Role)
		c.Next()
	}
}

// Dipasang SETELAH AuthRequired.
func AdminOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.GetString("role") != utils.RoleAdmin {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "hanya untuk admin"})
			return
		}
		c.Next()
	}
}

// Dipasang SETELAH AuthRequired.
func UserOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.GetString("role") != utils.RoleUser {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "hanya untuk user"})
			return
		}
		c.Next()
	}
}