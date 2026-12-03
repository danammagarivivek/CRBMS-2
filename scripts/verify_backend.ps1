# End-to-End REST API Verification Script for CRBMS
$baseUrl = "http://localhost:8085/api/v1"
$results = @()

function Test-Endpoint {
    param (
        [string]$Name,
        [string]$Method,
        [string]$Endpoint,
        [object]$Body = $null,
        [string]$Token = $null,
        [string]$ExpectedContentType = "application/json"
    )

    $headers = @{}
    if ($Token) {
        $headers["Authorization"] = "Bearer $Token"
    }

    $uri = "$baseUrl$Endpoint"
    try {
        $params = @{
            Uri = $uri
            Method = $Method
            Headers = $headers
        }

        if ($Body) {
            $params["Body"] = ($Body | ConvertTo-Json -Depth 5)
            $params["ContentType"] = "application/json"
        } elseif ($Method -eq "POST" -or $Method -eq "PUT") {
            $params["Body"] = "{}"
            $params["ContentType"] = "application/json"
        }

        $response = Invoke-RestMethod @params
        $script:results += [PSCustomObject]@{
            Workflow = $Name
            Method = $Method
            Endpoint = $Endpoint
            Status = "200 OK"
            Result = "PASS"
        }
        return $response
    } catch {
        $script:results += [PSCustomObject]@{
            Workflow = $Name
            Method = $Method
            Endpoint = $Endpoint
            Status = $_.Exception.Message
            Result = "FAIL"
        }
        return $null
    }
}

Write-Host "Starting CRBMS Backend E2E REST Verification..." -ForegroundColor Cyan

# 1. Admin Login
$loginBody = @{ email = "admin@company.com"; password = "Password123!" }
$loginRes = Test-Endpoint -Name "1. Admin Login" -Method "POST" -Endpoint "/auth/login" -Body $loginBody
$token = $loginRes.data.token
Write-Host "Obtained JWT Token: $($token.Substring(0, 15))..." -ForegroundColor Green

# 2. Current User Profile
$meRes = Test-Endpoint -Name "2. Get Current User" -Method "GET" -Endpoint "/auth/me" -Token $token

$ts = (Get-Date).Ticks

# 3. User Registration
$regBody = @{ fullName = "Test Engineer"; email = "engineer_$ts@company.com"; password = "Password123!"; role = "EMPLOYEE" }
$regRes = Test-Endpoint -Name "3. Register Corporate User" -Method "POST" -Endpoint "/auth/register" -Body $regBody
$empToken = $regRes.data.token

# 4. Get Departments
$deptRes = Test-Endpoint -Name "4. List Departments" -Method "GET" -Endpoint "/departments" -Token $token

# 5. Create Department
$shortCode = "Q" + ([Math]::Abs((Get-Date).Ticks % 1000000))
$newDept = @{ name = "Quality Assurance $ts"; code = $shortCode; description = "QA & Test Automation" }
$createDeptRes = Test-Endpoint -Name "5. Create Department" -Method "POST" -Endpoint "/departments" -Body $newDept -Token $token

# 6. Search Resources
$resRes = Test-Endpoint -Name "6. Search Resources" -Method "GET" -Endpoint "/resources?page=0&size=10" -Token $token

# 7. Create Resource
$newResource = @{ name = "Executive Boardroom Gamma"; category = "MEETING_ROOM"; location = "Building B - Floor 5"; capacity = 20; requiresApproval = $true; status = "AVAILABLE" }
$createRes = Test-Endpoint -Name "7. Create Resource" -Method "POST" -Endpoint "/resources" -Body $newResource -Token $token
$resourceId = $createRes.data.id

# 8. Update Resource
$updateResource = @{ name = "Executive Boardroom Gamma (Updated)"; category = "MEETING_ROOM"; location = "Building B - Floor 5"; capacity = 25; requiresApproval = $true; status = "AVAILABLE" }
$updateRes = Test-Endpoint -Name "8. Update Resource" -Method "PUT" -Endpoint "/resources/$resourceId" -Body $updateResource -Token $token

# 9. Create Single Booking (as Employee so approval-required resource enters PENDING_APPROVAL)
$start = (Get-Date).AddHours(2).ToString("yyyy-MM-ddTHH:mm:ss")
$end = (Get-Date).AddHours(3).ToString("yyyy-MM-ddTHH:mm:ss")
$bookingBody = @{ resourceId = $resourceId; startTime = $start; endTime = $end; purpose = "Strategy Sync Meeting" }
$createBookingRes = Test-Endpoint -Name "9. Create Single Booking" -Method "POST" -Endpoint "/bookings" -Body $bookingBody -Token $empToken
$bookingId = $createBookingRes.data.id

# 10. Create Recurring Booking
$recStart = (Get-Date).AddDays(1).ToString("yyyy-MM-ddTHH:mm:ss")
$recEnd = (Get-Date).AddDays(1).AddHours(1).ToString("yyyy-MM-ddTHH:mm:ss")
$recUntil = (Get-Date).AddDays(3).ToString("yyyy-MM-ddTHH:mm:ss")
$recBody = @{ resourceId = $resourceId; startTime = $recStart; endTime = $recEnd; purpose = "Daily Standup"; isRecurring = $true; recurrencePattern = "DAILY"; recurrenceEndDate = $recUntil }
$recBookingRes = Test-Endpoint -Name "10. Create Recurring Booking" -Method "POST" -Endpoint "/bookings/recurring" -Body $recBody -Token $token

# 11. Get User Bookings
$myBookingsRes = Test-Endpoint -Name "11. Get User Bookings" -Method "GET" -Endpoint "/bookings/my-bookings" -Token $token

# 12. Join Waitlist
$waitlistBody = @{ resourceId = $resourceId; startTime = $start; endTime = $end }
$waitlistRes = Test-Endpoint -Name "12. Join FIFO Waitlist" -Method "POST" -Endpoint "/waitlist/join" -Body $waitlistBody -Token $token

# 13. Approve Booking
$approveRes = Test-Endpoint -Name "13. Approve Booking Request" -Method "POST" -Endpoint "/approvals/$bookingId/approve" -Token $token

# 14. Check-in Booking
$checkInRes = Test-Endpoint -Name "14. Check In to Booking" -Method "POST" -Endpoint "/bookings/$bookingId/check-in" -Token $token

# 15. Cancel Booking & Trigger Waitlist
$cancelRes = Test-Endpoint -Name "15. Cancel Booking" -Method "POST" -Endpoint "/bookings/$bookingId/cancel" -Token $token

# 16. Schedule Maintenance
$maintStart = (Get-Date).AddDays(5).ToString("yyyy-MM-ddTHH:mm:ss")
$maintEnd = (Get-Date).AddDays(6).ToString("yyyy-MM-ddTHH:mm:ss")
$maintBody = @{ resourceId = $resourceId; startTime = $maintStart; endTime = $maintEnd; reason = "4K Display Firmware Upgrade" }
$maintRes = Test-Endpoint -Name "16. Schedule Maintenance" -Method "POST" -Endpoint "/maintenance" -Body $maintBody -Token $token

# 17. Get Notifications
$notifRes = Test-Endpoint -Name "17. Get User Notifications" -Method "GET" -Endpoint "/notifications" -Token $token

# 18. Get Analytics Dashboard
$analyticsRes = Test-Endpoint -Name "18. Get Analytics Dashboard" -Method "GET" -Endpoint "/analytics/dashboard" -Token $token

# 19. Export Reports (CSV, Excel, PDF)
$csvRes = Test-Endpoint -Name "19. Export CSV Report" -Method "GET" -Endpoint "/analytics/export/csv" -Token $token
$excelRes = Test-Endpoint -Name "20. Export Excel Report" -Method "GET" -Endpoint "/analytics/export/excel" -Token $token
$pdfRes = Test-Endpoint -Name "21. Export PDF Report" -Method "GET" -Endpoint "/analytics/export/pdf" -Token $token

# 22. Audit Logs
$auditRes = Test-Endpoint -Name "22. Get Audit Logs" -Method "GET" -Endpoint "/audit-logs" -Token $token

# 23. Admin User Management
$usersRes = Test-Endpoint -Name "23. List Admin Users" -Method "GET" -Endpoint "/admin/users" -Token $token

# Summary Table
Write-Host "`n================ VERIFICATION SUMMARY ================" -ForegroundColor Yellow
$script:results | Format-Table -AutoSize
