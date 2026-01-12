package com.example.websocketsdemo.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessage {
    private String content;
    private String sender;
    private MessageType type;
    @Builder.Default
    private Long timestamp = System.currentTimeMillis();

    public enum MessageType {
        CHAT,
        JOIN,
        LEAVE
    }
}
