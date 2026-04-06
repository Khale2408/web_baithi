using System.ComponentModel.DataAnnotations;

namespace SV22T1020634.Models.HR
{
    /// <summary>
    /// Nhân viên
    /// </summary>
    public class Employee
    {
        /// <summary>
        /// Mã nhân viên
        /// </summary>
        public int EmployeeID { get; set; }
        /// <summary>
        /// Họ và tên
        /// </summary>
        [Required]
        [StringLength(200)]
        public string FullName { get; set; } = string.Empty;
        /// <summary>
        /// Ngày sinh
        /// </summary>
        public DateTime? BirthDate { get; set; }
        /// <summary>
        /// Địa chỉ
        /// </summary>
        public string? Address { get; set; }
        /// <summary>
        /// Điện thoại
        /// </summary>
        [Phone]
        public string? Phone { get; set; }
        /// <summary>
        /// Email
        /// </summary>
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
        /// <summary>
        /// Tên file ảnh (nếu có)
        /// </summary>
        public string? Photo { get; set; }
        /// <summary>
        /// Nhân viên đang làm việc hay không?
        /// </summary>
        public bool? IsWorking { get; set; }
        /// <summary>
        /// Mật khẩu (hash)
        /// </summary>
        public string? Password { get; set; }
        /// <summary>
        /// Danh sách các role (phân cách bằng dấu phẩy)
        /// </summary>
        public string? RoleNames { get; set; }        
    }
}
