package com.crbms.modules.notification.service;

import com.crbms.common.exception.ResourceNotFoundException;
import com.crbms.common.response.PageResponse;
import com.crbms.modules.booking.domain.Booking;
import com.crbms.modules.notification.domain.Notification;
import com.crbms.modules.notification.domain.NotificationType;
import com.crbms.modules.notification.repository.NotificationRepository;
import com.crbms.modules.user.domain.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final JavaMailSender mailSender;

    @Transactional
    public Notification sendNotification(User user, Booking booking, String title, String message, NotificationType type) {
        Notification notification = Notification.builder()
                .user(user)
                .booking(booking)
                .title(title)
                .message(message)
                .type(type)
                .isRead(false)
                .build();

        notification = notificationRepository.save(notification);
        
        final String email = user.getEmail();
        java.util.concurrent.CompletableFuture.runAsync(() -> {
            sendEmailAsync(email, title, message);
        });
        
        return notification;
    }

    public void sendEmailAsync(String to, String subject, String body) {
        try {
            SimpleMailMessage mailMessage = new SimpleMailMessage();
            mailMessage.setTo(to);
            mailMessage.setSubject(subject);
            mailMessage.setText(body);
            mailMessage.setFrom("no-reply@company.com");
            mailSender.send(mailMessage);
            log.info("Email sent successfully to {}", to);
        } catch (Exception ex) {
            log.warn("Failed to send email to {}: {} (In-app notification persisted)", to, ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<Notification> getUserNotifications(Long userId, Pageable pageable) {
        Page<Notification> page = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public void markAsRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with id: " + notificationId));
        if (!notification.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Notification not found for user");
        }
        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        List<Notification> unread = notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId);
        unread.forEach(n -> n.setIsRead(true));
        notificationRepository.saveAll(unread);
    }
}
