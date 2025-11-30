import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, SafeAreaView, View, StatusBar, Platform, Alert, Modal, Text, TouchableOpacity, FlatList, Animated, Dimensions } from 'react-native';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ChatInterface from './components/ChatInterface';
import InputArea from './components/InputArea';
import { sendChat } from './services/api';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SIDEBAR_WIDTH = SCREEN_WIDTH * 0.75;

const LANGUAGES = [
  { id: 'en', name: 'English' },
  { id: 'ta', name: 'Tamil' },
  { id: 'hi', name: 'Hindi' },
  { id: 'te', name: 'Telugu' },
  { id: 'kn', name: 'Kannada' },
  { id: 'ml', name: 'Malayalam' },
  { id: 'bn', name: 'Bengali' },
  { id: 'gu', name: 'Gujarati' },
  { id: 'mr', name: 'Marathi' },
  { id: 'pa', name: 'Punjabi' },
];

const WELCOME_MESSAGE = {
  id: 'welcome',
  text: 'Hello! I am your AI Doctor. You can show me images, speak to me, or type your symptoms.',
  sender: 'bot',
};

export default function App() {
  // State for Chat Sessions
  const [sessions, setSessions] = useState({});
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [isSidebarVisible, setIsSidebarVisible] = useState(false);
  const sidebarAnim = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;

  // Current Chat State
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [language, setLanguage] = useState('English');
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [currentSound, setCurrentSound] = useState(null);
  const [playingMessageId, setPlayingMessageId] = useState(null);

  // Cleanup audio on unmount or when sound changes
  useEffect(() => {
    return () => {
      if (currentSound) {
        currentSound.unloadAsync();
      }
    };
  }, [currentSound]);

  // Load sessions on startup
  useEffect(() => {
    loadSessions();
  }, []);

  // Update current session when messages change
  useEffect(() => {
    if (currentSessionId && sessions[currentSessionId]) {
      const updatedSession = {
        ...sessions[currentSessionId],
        messages: messages,
        preview: messages.length > 1 ? messages[messages.length - 1].text : 'New Chat',
        timestamp: Date.now(),
      };

      // Only update if messages actually changed to avoid loops
      if (JSON.stringify(sessions[currentSessionId].messages) !== JSON.stringify(messages)) {
        const updatedSessions = { ...sessions, [currentSessionId]: updatedSession };
        setSessions(updatedSessions);
        saveSessions(updatedSessions);
      }
    }
  }, [messages]);

  const loadSessions = async () => {
    try {
      const storedSessions = await AsyncStorage.getItem('chatSessions');
      if (storedSessions) {
        const parsedSessions = JSON.parse(storedSessions);
        setSessions(parsedSessions);

        // Load the most recent session or create a new one
        const sessionIds = Object.keys(parsedSessions).sort((a, b) => parsedSessions[b].timestamp - parsedSessions[a].timestamp);
        if (sessionIds.length > 0) {
          loadSession(sessionIds[0], parsedSessions);
        } else {
          createNewSession();
        }
      } else {
        createNewSession();
      }
    } catch (error) {
      console.error('Failed to load sessions', error);
      createNewSession();
    }
  };

  const saveSessions = async (newSessions) => {
    try {
      await AsyncStorage.setItem('chatSessions', JSON.stringify(newSessions));
    } catch (error) {
      console.error('Failed to save sessions', error);
    }
  };

  const createNewSession = () => {
    const newId = Date.now().toString();
    const newSession = {
      id: newId,
      title: `Chat ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      messages: [WELCOME_MESSAGE],
      preview: 'New Chat',
      timestamp: Date.now(),
    };

    const updatedSessions = { ...sessions, [newId]: newSession };
    setSessions(updatedSessions);
    setCurrentSessionId(newId);
    setMessages([WELCOME_MESSAGE]);
    saveSessions(updatedSessions);
    closeSidebar();
  };

  const loadSession = (sessionId, currentSessions = sessions) => {
    if (currentSessions[sessionId]) {
      setCurrentSessionId(sessionId);
      setMessages(currentSessions[sessionId].messages);
      closeSidebar();
    }
  };

  const deleteSession = (sessionId) => {
    const updatedSessions = { ...sessions };
    delete updatedSessions[sessionId];
    setSessions(updatedSessions);
    saveSessions(updatedSessions);

    if (sessionId === currentSessionId) {
      const remainingIds = Object.keys(updatedSessions);
      if (remainingIds.length > 0) {
        loadSession(remainingIds[0], updatedSessions);
      } else {
        createNewSession();
      }
    }
  };

  const confirmDeleteSession = (sessionId) => {
    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to delete this chat?")) {
        deleteSession(sessionId);
      }
    } else {
      Alert.alert(
        "Delete Chat",
        "Are you sure you want to delete this chat?",
        [
          {
            text: "Cancel",
            style: "cancel"
          },
          {
            text: "Delete",
            onPress: () => deleteSession(sessionId),
            style: "destructive"
          }
        ]
      );
    }
  };

  const toggleSidebar = () => {
    if (isSidebarVisible) {
      closeSidebar();
    } else {
      openSidebar();
    }
  };

  const openSidebar = () => {
    setIsSidebarVisible(true);
    Animated.timing(sidebarAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeSidebar = () => {
    Animated.timing(sidebarAnim, {
      toValue: -SIDEBAR_WIDTH,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setIsSidebarVisible(false));
  };

  const handleSend = async ({ text, audioUri, imageUri }) => {
    // Add user message immediately
    const userMessage = {
      id: Date.now().toString(),
      text: text || (audioUri ? '🎤 Audio Message' : '📷 Image Message'),
      sender: 'user',
      imageUri: imageUri,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    // Update session title if it's the first user message
    if (messages.length === 1 && text) {
      const updatedSession = {
        ...sessions[currentSessionId],
        title: text.substring(0, 30) + (text.length > 30 ? '...' : ''),
      };
      const updatedSessions = { ...sessions, [currentSessionId]: updatedSession };
      setSessions(updatedSessions);
    }

    try {
      // Prepare history for backend
      const history = newMessages
        .filter(msg => msg.id !== 'welcome')
        .map(msg => ({
          role: msg.sender === 'user' ? 'user' : 'assistant',
          content: msg.text
        }));

      const response = await sendChat(text, audioUri, imageUri, history, language);

      // Add bot response
      const botMessage = {
        id: (Date.now() + 1).toString(),
        text: response.response,
        sender: 'bot',
        audioData: response.audio_base64, // Save audio data
      };
      setMessages(prev => [...prev, botMessage]);

      // Play audio if available
      if (response.audio_base64) {
        playAudio(response.audio_base64, botMessage.id);
      }

    } catch (error) {
      Alert.alert("Error", "Failed to get response from the doctor.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = async (base64Audio, messageId) => {
    try {
      // Stop any currently playing audio
      if (currentSound) {
        await currentSound.stopAsync();
        await currentSound.unloadAsync();
      }

      // If clicking the same message that is playing, just stop it (toggle behavior)
      if (playingMessageId === messageId && currentSound) {
        setPlayingMessageId(null);
        setCurrentSound(null);
        return;
      }

      const { sound } = await Audio.Sound.createAsync(
        { uri: `data:audio/mp3;base64,${base64Audio}` },
        { shouldPlay: true }
      );

      setCurrentSound(sound);
      setPlayingMessageId(messageId);

      sound.setOnPlaybackStatusUpdate(async (status) => {
        if (status.didJustFinish) {
          setCurrentSound(null);
          setPlayingMessageId(null);
          await sound.unloadAsync();
        }
      });
    } catch (error) {
      console.error("Failed to play audio", error);
    }
  };

  const stopAudio = async () => {
    if (currentSound) {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
      setCurrentSound(null);
      setPlayingMessageId(null);
    }
  };

  const renderLanguageItem = ({ item }) => (
    <TouchableOpacity
      style={styles.languageItem}
      onPress={() => {
        setLanguage(item.name);
        setLangModalVisible(false);
      }}
    >
      <Text style={[styles.languageText, language === item.name && styles.selectedLanguageText]}>
        {item.name}
      </Text>
      {language === item.name && <Ionicons name="checkmark" size={20} color="#4a90e2" />}
    </TouchableOpacity>
  );

  const renderSessionItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.sessionItem, item.id === currentSessionId && styles.activeSessionItem]}
      onPress={() => loadSession(item.id)}
    >
      <View style={styles.sessionInfo}>
        <Text style={[styles.sessionTitle, item.id === currentSessionId && styles.activeSessionText]} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.sessionPreview} numberOfLines={1}>
          {item.preview}
        </Text>
      </View>
      <TouchableOpacity onPress={() => confirmDeleteSession(item.id)} style={styles.deleteButton}>
        <Ionicons name="trash-outline" size={20} color="#ff6b6b" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={toggleSidebar} style={styles.menuButton}>
          <Ionicons name="menu" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Doctor</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => confirmDeleteSession(currentSessionId)} style={styles.headerButton}>
            <Ionicons name="trash-outline" size={24} color="#ff6b6b" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setLangModalVisible(true)} style={styles.langButton}>
            <Ionicons name="language" size={20} color="#4a90e2" />
            <Text style={styles.langButtonText}>{language}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        <ChatInterface
          messages={messages}
          isTyping={isLoading}
          onPlayAudio={playAudio}
          playingMessageId={playingMessageId}
        />

        <InputArea onSend={handleSend} isLoading={isLoading} />
      </View>

      {/* Sidebar Overlay */}
      {isSidebarVisible && (
        <TouchableOpacity style={styles.sidebarOverlay} activeOpacity={1} onPress={closeSidebar}>
          <Animated.View style={[styles.sidebar, { transform: [{ translateX: sidebarAnim }] }]}>
            <View style={styles.sidebarHeader}>
              <Text style={styles.sidebarTitle}>History</Text>
              <TouchableOpacity onPress={createNewSession} style={styles.newChatButton}>
                <Ionicons name="add" size={24} color="#fff" />
                <Text style={styles.newChatText}>New Chat</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={Object.values(sessions).sort((a, b) => b.timestamp - a.timestamp)}
              renderItem={renderSessionItem}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.sessionList}
            />
          </Animated.View>
        </TouchableOpacity>
      )}

      {/* Language Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={langModalVisible}
        onRequestClose={() => setLangModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Language</Text>
              <TouchableOpacity onPress={() => setLangModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={LANGUAGES}
              renderItem={renderLanguageItem}
              keyExtractor={item => item.id}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 10,
  },
  menuButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerButton: {
    padding: 5,
  },
  langButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    backgroundColor: '#f0f2f5',
    borderRadius: 20,
  },
  langButtonText: {
    marginLeft: 5,
    color: '#4a90e2',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  // Sidebar Styles
  sidebarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 20,
  },
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: '#fff',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  sidebarHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    backgroundColor: '#f8f9fa',
  },
  sidebarTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 20,
    color: '#1a1a1a',
    letterSpacing: 0.5,
  },
  newChatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4a90e2',
    padding: 12,
    borderRadius: 10,
  },
  newChatText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 5,
    fontSize: 16,
  },
  sessionList: {
    padding: 10,
  },
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  activeSessionItem: {
    backgroundColor: '#e3f2fd',
    borderWidth: 1,
    borderColor: '#4a90e2',
  },
  sessionInfo: {
    flex: 1,
  },
  sessionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  activeSessionText: {
    color: '#4a90e2',
  },
  sessionPreview: {
    fontSize: 12,
    color: '#666',
  },
  deleteButton: {
    padding: 5,
    marginLeft: 10,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '50%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  languageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  languageText: {
    fontSize: 16,
    color: '#333',
  },
  selectedLanguageText: {
    color: '#4a90e2',
    fontWeight: 'bold',
  },
  audioControlContainer: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  audioControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 10,
  },
  audioControlText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ff4444',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  stopButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  },
});
