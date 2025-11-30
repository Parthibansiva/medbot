import React, { useRef, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, Image, ActivityIndicator, TouchableOpacity } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { Ionicons } from '@expo/vector-icons';

const MessageBubble = ({ message, onPlayAudio, isPlaying }) => {
    const isUser = message.sender === 'user';
    const hasAudio = !!message.audioData;

    return (
        <View style={[
            styles.bubbleContainer,
            isUser ? styles.userBubbleContainer : styles.botBubbleContainer
        ]}>
            {message.imageUri && (
                <Image source={{ uri: message.imageUri }} style={styles.messageImage} />
            )}
            <View style={[
                styles.bubble,
                isUser ? styles.userBubble : styles.botBubble
            ]}>
                {isUser ? (
                    <Text style={styles.userText}>{message.text}</Text>
                ) : (
                    <View>
                        <Markdown style={markdownStyles}>
                            {message.text}
                        </Markdown>
                        {hasAudio && (
                            <TouchableOpacity
                                style={[styles.audioButton, isPlaying && styles.audioButtonPlaying]}
                                onPress={() => onPlayAudio(message.audioData, message.id)}
                            >
                                <Ionicons
                                    name={isPlaying ? "stop" : "volume-high"}
                                    size={20}
                                    color={isPlaying ? "#fff" : "#4a90e2"}
                                />
                                <Text style={[styles.audioButtonText, isPlaying && styles.audioButtonTextPlaying]}>
                                    {isPlaying ? "Stop Speaking" : "Listen"}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </View>
        </View>
    );
};

const ChatInterface = ({ messages, isTyping, onPlayAudio, playingMessageId }) => {
    const flatListRef = useRef();

    useEffect(() => {
        if (messages.length > 0) {
            flatListRef.current?.scrollToEnd({ animated: true });
        }
    }, [messages]);

    return (
        <View style={styles.container}>
            <FlatList
                ref={flatListRef}
                data={messages}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <MessageBubble
                        message={item}
                        onPlayAudio={onPlayAudio}
                        isPlaying={playingMessageId === item.id}
                    />
                )}
                contentContainerStyle={styles.listContent}
                ListFooterComponent={
                    isTyping && (
                        <View style={styles.typingContainer}>
                            <ActivityIndicator size="small" color="#4a90e2" />
                            <Text style={styles.typingText}>Doctor is thinking...</Text>
                        </View>
                    )
                }
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f7fb',
    },
    listContent: {
        padding: 15,
        paddingBottom: 20,
    },
    bubbleContainer: {
        marginBottom: 15,
        maxWidth: '85%',
    },
    userBubbleContainer: {
        alignSelf: 'flex-end',
        alignItems: 'flex-end',
    },
    botBubbleContainer: {
        alignSelf: 'flex-start',
        alignItems: 'flex-start',
    },
    bubble: {
        padding: 16,
        borderRadius: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    userBubble: {
        backgroundColor: '#2196F3', // Material Blue
        borderBottomRightRadius: 4,
    },
    botBubble: {
        backgroundColor: '#ffffff',
        borderBottomLeftRadius: 4,
        borderWidth: 0, // Removed border for cleaner look
    },
    userText: {
        color: '#ffffff',
        fontSize: 16,
    },
    messageImage: {
        width: 200,
        height: 200,
        borderRadius: 12,
        marginBottom: 5,
    },
    typingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 10,
        marginBottom: 10,
    },
    typingText: {
        marginLeft: 8,
        color: '#666',
        fontSize: 14,
    },
    audioButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        paddingVertical: 8,
        paddingHorizontal: 16,
        backgroundColor: '#f1f3f4',
        borderRadius: 20,
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    audioButtonPlaying: {
        backgroundColor: '#ff4444',
    },
    audioButtonText: {
        marginLeft: 6,
        color: '#4a90e2',
        fontWeight: '600',
        fontSize: 14,
    },
    audioButtonTextPlaying: {
        color: '#fff',
    },
});

const markdownStyles = {
    body: {
        fontSize: 16,
        color: '#333',
    },
    paragraph: {
        marginBottom: 10,
    },
};

export default ChatInterface;
