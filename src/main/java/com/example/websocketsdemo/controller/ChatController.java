package com.example.websocketsdemo.controller;

import com.example.websocketsdemo.model.ChatMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.messaging.MessageHeaders;
import org.springframework.messaging.simp.SimpMessageType;

@Controller
@RequiredArgsConstructor
public class ChatController {

    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/chat")
    @SendTo("/topic/messages")
    public ChatMessage sendMessage(@Payload ChatMessage chatMessage) {
        return chatMessage;
    }

    @MessageMapping("/chat.addUser")
    @SendTo("/topic/messages")
    public ChatMessage addUser(@Payload ChatMessage chatMessage,
                                SimpMessageHeaderAccessor headerAccessor) {
        headerAccessor.getSessionAttributes().put("username", chatMessage.getSender());
        return chatMessage;
    }

    @MessageMapping("/greetings")
    public void reply(@Payload String message, SimpMessageHeaderAccessor headerAccessor) {
        String username = (String) headerAccessor.getSessionAttributes().get("username");
        if (username == null) {
            username = "Anonymous";
        }
        String reply = "Hello " + username + ": " + message;
        String sessionId = headerAccessor.getSessionId();

        messagingTemplate.convertAndSendToUser(
            sessionId,
            "/queue/greetings",
            reply,
            createHeaders(sessionId)
        );
    }

    @MessageMapping("/private")
    public void sendPrivateMessage(@Payload ChatMessage message, SimpMessageHeaderAccessor headerAccessor) {
        String username = (String) headerAccessor.getSessionAttributes().get("username");
        if (username == null) {
            username = message.getSender();
        }
        message.setSender(username);
        String sessionId = headerAccessor.getSessionId();

        messagingTemplate.convertAndSendToUser(
            sessionId,
            "/queue/private",
            message,
            createHeaders(sessionId)
        );
    }

    @MessageMapping("/notification")
    public void sendNotification(@Payload ChatMessage message, SimpMessageHeaderAccessor headerAccessor) {
        String username = (String) headerAccessor.getSessionAttributes().get("username");
        if (username == null) {
            username = message.getSender();
        }

        ChatMessage notification = new ChatMessage();
        notification.setType(ChatMessage.MessageType.CHAT);
        notification.setSender("System");
        notification.setContent("Personal notification for " + username + ": " + message.getContent());
        String sessionId = headerAccessor.getSessionId();

        messagingTemplate.convertAndSendToUser(
            sessionId,
            "/queue/notification",
            notification,
            createHeaders(sessionId)
        );
    }

    @MessageMapping("/echo")
    public void echoMessage(@Payload String message, SimpMessageHeaderAccessor headerAccessor) {
        String username = (String) headerAccessor.getSessionAttributes().get("username");
        if (username == null) {
            username = "Anonymous";
        }
        String echoResponse = "Echo for " + username + ": " + message;
        String sessionId = headerAccessor.getSessionId();

        messagingTemplate.convertAndSendToUser(
            sessionId,
            "/queue/echo",
            echoResponse,
            createHeaders(sessionId)
        );
    }

    @MessageMapping("/broadcast-to-all-users")
    @SendTo("/topic/messages")
    public ChatMessage broadcastToAllUsers(@Payload String message) {
        ChatMessage broadcastMessage = new ChatMessage();
        broadcastMessage.setType(ChatMessage.MessageType.CHAT);
        broadcastMessage.setSender("System");
        broadcastMessage.setContent("Broadcast: " + message);
        return broadcastMessage;
    }

    private MessageHeaders createHeaders(String sessionId) {
        SimpMessageHeaderAccessor headerAccessor = SimpMessageHeaderAccessor.create(SimpMessageType.MESSAGE);
        headerAccessor.setSessionId(sessionId);
        headerAccessor.setLeaveMutable(true);
        return headerAccessor.getMessageHeaders();
    }
}
