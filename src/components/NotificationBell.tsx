import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    AppState,
    Easing,
    Linking,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
    INBOX_LIMIT,
    type InboxNotification,
} from "@/services/notificationinbox";

import {
    fetchInboxForInstallation,
    NOTIFICATION_READ_KEY as READ_KEY,
} from "@/services/notificationInboxScope";

import { useNotificationInboxStore } from "@/store/notificationInboxStore";
import { colors } from "@/styles/colors";

function categoryLabel(category: string): string {
    switch (category) {
        case "catalog": return "Catalog update";
        case "feature": return "New feature";
        case "improvement": return "Improvement";
        case "bug_fix": return "Bug fix";
        case "collector_tip": return "Collector tip";
        case "news": return "Collector news";
        case "seasonal": return "Seasonal";
        default: return "Announcement";
    }
}

function dateLabel(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export default function NotificationBell() {
    const [visible, setVisible] = useState(false);
    const { width: screenWidth } = useWindowDimensions();
    const slide = useRef(new Animated.Value(1)).current;
    const closingRef = useRef(false);
    const visibleRef = useRef(false);
    const translateX = slide.interpolate({
        inputRange: [0, 1],
        outputRange: [0, screenWidth],
    });
    const [items, setItems] = useState<InboxNotification[]>([]);
    const [readIds, setReadIds] = useState<Set<string>>(new Set());
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [storageError, setStorageError] = useState(false);

    const readRef = useRef<Set<string> | null>(null);
    const writeQueue = useRef<Promise<void>>(Promise.resolve());
    const requestRef = useRef(0);
    const focusedRef = useRef(false);

    const refresh = useCallback(async () => {
        const request = ++requestRef.current;
        setLoading(true);
        try {
            // Load read state before showing notifications, so the badge doesn't
            // briefly show already-read messages as new.
            if (readRef.current === null) {
                const raw = await AsyncStorage.getItem(READ_KEY);
                const parsed: unknown = raw ? JSON.parse(raw) : [];
                if (!Array.isArray(parsed) || !parsed.every((id) => typeof id === "string")) {
                    throw new Error("Invalid saved notification read state.");
                }
                if (!focusedRef.current || request !== requestRef.current) return;
                const restored = new Set<string>(parsed);
                readRef.current = restored;
                setReadIds(restored);
            }

            const notifications = await fetchInboxForInstallation();
            if (!focusedRef.current || request !== requestRef.current) return;
            setItems(notifications);
            setError(false);
        } catch (err) {
            if (!focusedRef.current || request !== requestRef.current) return;
            console.warn("[Notification Inbox] Refresh failed", err);
            setError(true);
        } finally {
            if (focusedRef.current && request === requestRef.current) {
                setLoading(false);
            }
        }
    }, []);

    const unreadCount = items.filter((item) => !readIds.has(item.id)).length;
    // Keep the currently expanded message visible until the user finishes reading.
    // Previously read messages stay hidden across inbox visits and app restarts.
    const visibleItems = items.filter(
        (item) => !readIds.has(item.id) || item.id === expandedId,
    );

    const markRead = (ids: string[]) => {
        const next = new Set(readRef.current ?? []);
        let changed = false;
        for (const id of ids) {
            if (!next.has(id)) {
                next.add(id);
                changed = true;
            }
        }
        if (!changed && !storageError) return;

        readRef.current = next;
        setReadIds(next);
        const serialized = JSON.stringify([...next]);
        // Serialize writes to avoid losing read state during rapid taps.
        writeQueue.current = writeQueue.current
            .catch(() => undefined)
            .then(async () => {
                try {
                    await AsyncStorage.setItem(READ_KEY, serialized);
                    setStorageError(false);
                } catch (err) {
                    console.warn("[Notification Inbox] Unable to save read state", err);
                    setStorageError(true);
                }
            });
    };

    const animateInboxOpen = useCallback(() => {
        if (closingRef.current) return;
        Animated.timing(slide, {
            toValue: 0,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [slide]);

    const openInbox = useCallback(() => {
        if (visibleRef.current) {
            if (closingRef.current) {
                closingRef.current = false;
                slide.stopAnimation();
                animateInboxOpen();
            }
            void refresh();
            return;
        }

        closingRef.current = false;
        slide.stopAnimation();
        slide.setValue(1);
        setExpandedId(null);
        visibleRef.current = true;
        setVisible(true);
        void refresh();
    }, [slide, refresh, animateInboxOpen]);

    useFocusEffect(
        useCallback(() => {
            focusedRef.current = true;
            let previousState = AppState.currentState;

            const consumePendingOpen = (requestId: string) => {
                useNotificationInboxStore.getState().consumeOpen(requestId);
                openInbox();
            };

            const unsubscribe = useNotificationInboxStore.subscribe((state, previous) => {
                if (!focusedRef.current) return;
                if (state.pendingOpen && state.pendingOpen !== previous.pendingOpen) {
                    consumePendingOpen(state.pendingOpen);
                } else if (state.refreshRevision !== previous.refreshRevision) {
                    void refresh();
                }
            });

            const pending = useNotificationInboxStore.getState().pendingOpen;
            if (pending) {
                consumePendingOpen(pending);
            } else {
                void refresh();
            }

            const listener = AppState.addEventListener("change", (state) => {
                if (state === "active" && previousState !== "active") void refresh();
                previousState = state;
            });
            return () => {
                focusedRef.current = false;
                requestRef.current++;
                listener.remove();
                unsubscribe();
            };
        }, [refresh, openInbox]),
    );

    const closeInbox = () => {
        if (closingRef.current) return;
        closingRef.current = true;
        Animated.timing(slide, {
            toValue: 1,
            duration: 220,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
        }).start(({ finished }) => {
            if (!finished || !closingRef.current) return;
            visibleRef.current = false;
            setVisible(false);
            setExpandedId(null);
        });
    };

    const openLink = async (url: string) => {
        // Only open explicit HTTPS links, not arbitrary application schemes.
        if (!/^https:\/\/[^\s]+$/i.test(url)) return;
        try {
            await Linking.openURL(url);
        } catch {
            Alert.alert("Unable to open link", "Please try again later.");
        }
    };

    return (
        <>
            <TouchableOpacity
                style={styles.bell}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
                onPress={openInbox}
            >
                <Ionicons
                    name={unreadCount ? "notifications" : "notifications-outline"}
                    size={25}
                    color={colors.primary}
                />
                {unreadCount > 0 && (
                    <View style={styles.badge} pointerEvents="none">
                        <Text style={styles.badgeText}>{unreadCount}</Text>
                    </View>
                )}
            </TouchableOpacity>

            <Modal
                visible={visible}
                transparent
                animationType="none"
                onShow={animateInboxOpen}
                onRequestClose={closeInbox}
            >
                <Animated.View style={{ flex: 1, transform: [{ translateX }] }}>
                    <SafeAreaView style={styles.screen}>
                        <View style={styles.header}>
                            <TouchableOpacity style={styles.back} onPress={closeInbox}
                                accessibilityRole="button" accessibilityLabel="Close notifications">
                                <Ionicons name="arrow-back" size={24} color={colors.textOnDark} />
                            </TouchableOpacity>
                            <Text style={styles.heading}>Notifications</Text>
                            <TouchableOpacity
                                accessibilityRole="button"
                                accessibilityLabel="Mark all notifications as read"
                                disabled={!unreadCount}
                                onPress={() => {
                                    markRead(items.map((item) => item.id));
                                    setExpandedId(null);
                                }}
                                style={styles.markAll}
                            >
                                <Text style={[styles.action, !unreadCount && styles.disabled]}>
                                    Mark all read
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView
                            contentContainerStyle={styles.content}
                            refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh}
                                colors={[colors.primary]} tintColor={colors.primary} />}
                        >
                            {error && (
                                <View style={styles.notice}>
                                    <Text style={styles.muted}>
                                        {items.length ? "Unable to refresh. Showing previous notifications." : "Unable to load notifications."}
                                    </Text>
                                    <TouchableOpacity onPress={() => void refresh()} accessibilityRole="button">
                                        <Text style={styles.action}>Try again</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                            {storageError && (
                                <View style={styles.notice}>
                                    <Text style={styles.muted}>Read status couldn't be saved on this device.</Text>
                                    <TouchableOpacity onPress={() => markRead([])} accessibilityRole="button">
                                        <Text style={styles.action}>Retry saving</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                            {loading && visibleItems.length === 0 && (
                                <ActivityIndicator style={styles.empty} size="large" color={colors.primary} />
                            )}
                            {!loading && !error && visibleItems.length === 0 && (
                                <View style={styles.empty}>
                                    <Ionicons name="notifications-outline" size={44} color={colors.textSecondaryOnDark} />
                                    <Text style={styles.heading}>You're all caught up</Text>
                                    <Text style={styles.muted}>New notifications will appear here.</Text>
                                </View>
                            )}
                            {visibleItems.map((item) => {
                                const unread = !readIds.has(item.id);
                                const expanded = expandedId === item.id;
                                return (
                                    <View key={item.id} style={[styles.card, unread && styles.unreadCard]}>
                                        <TouchableOpacity
                                            activeOpacity={0.8}
                                            accessibilityRole="button"
                                            accessibilityLabel={`${unread ? "Unread. " : ""}${item.title}`}
                                            accessibilityState={{ expanded }}
                                            onPress={() => {
                                                markRead([item.id]);
                                                setExpandedId(expanded ? null : item.id);
                                            }}
                                            style={styles.cardButton}
                                        >
                                            <View style={styles.meta}>
                                                <Text style={styles.category}>{categoryLabel(item.category)}</Text>
                                                <Text style={styles.date}>{dateLabel(item.published_at)}</Text>
                                            </View>
                                            <View style={styles.titleRow}>
                                                {unread && <View style={styles.dot} />}
                                                <Text style={styles.title}>{item.title}</Text>
                                                <Ionicons name={expanded ? "chevron-up" : "chevron-down"}
                                                    size={18} color={colors.textSecondaryOnDark} />
                                            </View>
                                            <Text style={styles.description} numberOfLines={expanded ? undefined : 2}>
                                                {item.description}
                                            </Text>
                                        </TouchableOpacity>
                                        {expanded && item.link_url && /^https:\/\/[^\s]+$/i.test(item.link_url) ? (
                                            <TouchableOpacity
                                                accessibilityRole="link"
                                                onPress={() => void openLink(item.link_url!)}
                                                style={styles.link}
                                            >
                                                <Text style={styles.action}>Learn more</Text>
                                                <Ionicons name="open-outline" size={16} color={colors.primary} />
                                            </TouchableOpacity>
                                        ) : null}
                                    </View>
                                );
                            })}
                            {items.length === INBOX_LIMIT && visibleItems.length > 0 && (
                                <Text style={styles.footer}>Unread messages from the latest {INBOX_LIMIT} notifications.</Text>
                            )}
                        </ScrollView>
                    </SafeAreaView>
                </Animated.View>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    bell: {
        width: 48, height: 48, borderRadius: 24, alignItems: "center",
        justifyContent: "center", backgroundColor: colors.surfaceCardDark, flexShrink: 0
    },
    badge: {
        position: "absolute", right: -2, top: -2, minWidth: 20, height: 20,
        paddingHorizontal: 4, borderRadius: 10, alignItems: "center", justifyContent: "center",
        backgroundColor: colors.primary, borderWidth: 1, borderColor: colors.backgroundDark
    },
    badgeText: { color: colors.textOnPrimary, fontSize: 11, fontWeight: "800" },
    screen: { flex: 1, backgroundColor: colors.backgroundDark },
    header: {
        flexDirection: "row", alignItems: "center", gap: 8,
        paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.borderDark
    },
    back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
    heading: { flexShrink: 1, color: colors.textOnDark, fontSize: 20, fontWeight: "800" },
    markAll: { marginLeft: "auto", minHeight: 44, justifyContent: "center", paddingLeft: 8 },
    action: { color: colors.primary, fontSize: 14, fontWeight: "700" },
    disabled: { color: colors.textSecondaryOnDark },
    content: { padding: 16, paddingBottom: 32, gap: 12, flexGrow: 1 },
    notice: { gap: 8, backgroundColor: colors.surfaceCardDark, padding: 14, borderRadius: 12 },
    muted: { color: colors.textSecondaryOnDark, fontSize: 14, lineHeight: 21 },
    empty: { alignItems: "center", justifyContent: "center", paddingVertical: 48, gap: 12 },
    card: { borderRadius: 14, borderWidth: 1, borderColor: colors.borderDark, backgroundColor: colors.surfaceCardDark },
    unreadCard: { borderColor: colors.primary },
    cardButton: { padding: 16, gap: 9 },
    meta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" },
    category: { color: colors.primary, fontSize: 12, fontWeight: "700" },
    date: { color: colors.textSecondaryOnDark, fontSize: 12 },
    titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    title: { flex: 1, color: colors.textOnDark, fontSize: 16, fontWeight: "700" },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
    description: { color: colors.textLightOnDark, fontSize: 14, lineHeight: 21 },
    link: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingBottom: 16, minHeight: 44 },
    footer: { color: colors.textSecondaryOnDark, fontSize: 12, textAlign: "center", marginTop: 8 },
});