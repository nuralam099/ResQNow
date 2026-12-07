import ResultsModal from "@/components/ResultsModal";
import { Place, searchNearby } from "@/services/overpass";
import * as Location from "expo-location";
import { useRef, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";

// তিনটা সার্ভিসের জন্য একই রং (অ্যাপের প্রাইমারি টিল)
const SERVICE_COLOR = "#167D8D";

const services = [
  {
    id: "hospital",
    name: "Hospital",
    label: "hospitals",
    amenity: "hospital",
    radius: 5000,
    icon: "🏥",
    color: SERVICE_COLOR,
    description: "Find nearby hospitals",
  },
  {
    id: "police",
    name: "Police",
    label: "police stations",
    amenity: "police",
    radius: 5000,
    icon: "👮",
    color: SERVICE_COLOR,
    description: "Find nearby police stations",
  },
  {
    id: "fire",
    name: "Fire Service",
    label: "fire stations",
    amenity: "fire_station",
    radius: 10000,
    icon: "🚒",
    color: SERVICE_COLOR,
    description: "Find nearby fire stations",
  },
];

type Service = (typeof services)[number];

export default function HomeScreen() {
  const [selectedService, setSelectedService] = useState("");
  const [location, setLocation] =
    useState<Location.LocationObjectCoords | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const [nearbyPlaces, setNearbyPlaces] = useState<Place[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const searchId = useRef(0);

  const selected = services.find((s) => s.id === selectedService);

  // Detect current location
  const handleLocationPress = async () => {
    try {
      setIsLocating(true);

      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission Denied",
          "Please allow location permission to detect your location."
        );
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      // সফল হলে আলাদা Alert লাগে না, কার্ডেই "Location Detected ✓" দেখায়
      setLocation(currentLocation.coords);
    } catch (error) {
      Alert.alert(
        "Location Error",
        "Unable to detect your current location. Please try again."
      );
    } finally {
      setIsLocating(false);
    }
  };

  // Search nearby places (hospital / police / fire)
  const runSearch = async (service: Service) => {
    if (!location) {
      Alert.alert(
        "Location Required",
        "Your current location is not detected. Please turn on your phone's Location/GPS and tap 'Detect Your Location' first.",
        [
          {
            text: "OK",
            style: "default",
          },
        ]
      );
      return;
    }

    setModalVisible(true);

    // একটা সার্চ চলতে থাকলে অন্যটার ফলাফল যেন ওভাররাইট না করে
    const currentSearch = ++searchId.current;

    try {
      setIsSearching(true);
      setSearchError("");
      setNearbyPlaces([]);

      const places = await searchNearby(
        service.amenity,
        service.radius,
        location.latitude,
        location.longitude
      );

      if (currentSearch !== searchId.current) return;
      setNearbyPlaces(places);

      if (places.length === 0) {
        setSearchError(
          `No ${service.label} found within ${service.radius / 1000} KM.`
        );
      }
    } catch (error) {
      if (currentSearch !== searchId.current) return;
      setSearchError(error instanceof Error ? error.message : String(error));
    } finally {
      if (currentSearch === searchId.current) setIsSearching(false);
    }
  };

  // এক ট্যাপে জাতীয় জরুরি সেবা ৯৯৯ এ কল (ইন্টারনেট ছাড়াও কাজ করে)
  const callEmergency = () => {
    Linking.openURL("tel:999").catch(() =>
      Alert.alert("Call Error", "Unable to open the phone dialer.")
    );
  };

  const handleServicePress = async (service: Service) => {
    try {
      // Check whether GPS is enabled
      const locationEnabled = await Location.hasServicesEnabledAsync();

      if (!locationEnabled) {
        Alert.alert(
          "Location Required",
          "Please turn on your phone's Location/GPS first. Then detect your current location to find nearby emergency services."
        );
        return;
      }

      // Check whether location has been detected
      if (!location) {
        Alert.alert(
          "Location Not Detected",
          "Please tap 'Detect Your Location' first."
        );
        return;
      }

      setSelectedService(service.id);
      runSearch(service);
    } catch (error) {
      Alert.alert(
        "Location Error",
        "Unable to check your location. Please try again."
      );
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#EAF4F4" barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.logoIcon}>🚨</Text>
          </View>

          <View style={styles.headerText}>
            <Text style={styles.appName}>ResQNow</Text>
            <Text style={styles.tagline}>EMERGENCY ASSISTANCE PLATFORM</Text>
          </View>

          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>BD</Text>
          </View>
        </View>

        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeBadge}>HERE TO HELP</Text>

          <Text style={styles.welcomeTitle}>
            Find Emergency{"\n"}
            <Text style={{ color: "#167D8D" }}>Services Near You</Text>
          </Text>

          <Text style={styles.welcomeDescription}>
            Quickly locate nearby hospitals, police stations and fire services
            whenever you need help.
          </Text>
        </View>

        {/* 999 Emergency Call */}
        <Pressable
          style={styles.callCard}
          onPress={callEmergency}
          accessibilityRole="button"
          accessibilityLabel="Call 999 national emergency service"
        >
          <View style={styles.callIcon}>
            <Text style={{ fontSize: 26 }}>📞</Text>
          </View>

          <View style={styles.callText}>
            <Text style={styles.callTitle}>Call 999</Text>
            <Text style={styles.callDescription}>
              National emergency helpline. Tap to call now.
            </Text>
          </View>

          <Text style={styles.callArrow}>→</Text>
        </Pressable>

        {/* Location Card */}
        <Pressable
          style={[styles.locationCard, { marginTop: 14 }]}
          onPress={handleLocationPress}
          disabled={isLocating}
        >
          <View style={styles.locationIcon}>
            <Text style={{ fontSize: 27 }}>📍</Text>
          </View>

          <View style={styles.locationText}>
            <Text style={styles.locationTitle}>
              {location ? "Location Detected" : "Detect Your Location"}
            </Text>

            <Text style={styles.locationDescription}>
              {isLocating
                ? "Detecting your current location..."
                : location
                ? "Your current location is ready"
                : "Tap here to find emergency services nearby"}
            </Text>
          </View>

          <View style={styles.locationAction}>
            <Text style={styles.locationActionText}>
              {isLocating ? "..." : location ? "✓" : "→"}
            </Text>
          </View>
        </Pressable>

        {/* Emergency Services */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Emergency Services</Text>

          <Text style={styles.sectionDescription}>
            Select a service to find nearby facilities.
          </Text>
        </View>

        {services.map((service) => {
          const isSelected = selectedService === service.id;

          return (
            <Pressable
              key={service.id}
              style={[
                styles.serviceCard,
                isSelected && styles.selectedCard,
                // সিলেক্ট করলে ওই সার্ভিসের নিজের রং বর্ডার ও হালকা ব্যাকগ্রাউন্ডে দেখাবে
                isSelected && {
                  borderColor: service.color,
                  backgroundColor: service.color + "12",
                },
              ]}
              onPress={() => handleServicePress(service)}
            >
              <View
                style={[
                  styles.serviceIcon,
                  { backgroundColor: service.color + "18" },
                ]}
              >
                <Text style={styles.serviceEmoji}>{service.icon}</Text>
              </View>

              <View style={styles.serviceInfo}>
                <Text style={styles.serviceName}>{service.name}</Text>
                <Text style={styles.serviceDescription}>
                  {service.description}
                </Text>
              </View>

              <View style={styles.serviceArrowBox}>
                <Text style={styles.serviceArrow}>›</Text>
              </View>
            </Pressable>
          );
        })}

        {/* Emergency Notice */}
        <View style={styles.noticeCard}>
          <Text style={styles.noticeIcon}>ℹ️</Text>

          <View style={styles.noticeText}>
            <Text style={styles.noticeTitle}>Emergency Information</Text>

            <Text style={styles.noticeDescription}>
              Facility information depends on available map data and internet
              connectivity.
            </Text>
          </View>
        </View>

        {/* Footer */}
        <Text style={styles.footer}>ResQNow © 2026</Text>
      </ScrollView>

      {/* Results Popup */}
      <ResultsModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onRetry={() => selected && runSearch(selected)}
        title={selected?.label ?? ""}
        icon={selected?.icon ?? ""}
        color={selected?.color ?? SERVICE_COLOR}
        isSearching={isSearching}
        error={searchError}
        places={nearbyPlaces}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EAF4F4",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 20,
  },

  logo: {
    width: 55,
    height: 55,
    borderRadius: 16,
    backgroundColor: "#FDE8EA",
    justifyContent: "center",
    alignItems: "center",
  },

  logoIcon: {
    fontSize: 30,
  },

  headerText: {
    marginLeft: 12,
    flex: 1,
  },

  appName: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#102A43",
  },

  // পরিবর্তন: গাঢ় রং
  tagline: {
    fontSize: 10,
    color: "#486581",
    marginTop: 4,
    letterSpacing: 1,
  },

  headerBadge: {
    backgroundColor: "#DDF1F0",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },

  headerBadgeText: {
    color: "#167D8D",
    fontSize: 12,
    fontWeight: "bold",
  },

  welcomeSection: {
    paddingHorizontal: 22,
    marginTop: 22,
    marginBottom: 25,
  },

  welcomeBadge: {
    color: "#167D8D",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1.5,
    marginBottom: 10,
  },

  welcomeTitle: {
    fontSize: 27,
    fontWeight: "bold",
    color: "#102A43",
    lineHeight: 35,
  },

  welcomeDescription: {
    fontSize: 13,
    color: "#627D98",
    marginTop: 10,
    lineHeight: 21,
  },

  callCard: {
    marginHorizontal: 20,
    padding: 17,
    backgroundColor: "#D64550",
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#D64550",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },

  callIcon: {
    width: 52,
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },

  callText: {
    flex: 1,
    marginLeft: 13,
  },

  callTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
  },

  callDescription: {
    fontSize: 12,
    color: "#FFFFFF",
    marginTop: 4,
    lineHeight: 17,
  },

  callArrow: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginLeft: 8,
  },

  locationCard: {
    marginHorizontal: 20,
    padding: 17,
    backgroundColor: "#DDF1F0",
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#C8E1E0",
  },

  locationIcon: {
    width: 52,
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },

  locationText: {
    flex: 1,
    marginLeft: 13,
  },

  locationTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#102A43",
  },

  // পরিবর্তন: গাঢ় রং
  locationDescription: {
    fontSize: 11,
    color: "#486581",
    marginTop: 6,
    lineHeight: 17,
  },

  // পরিবর্তন: বাটন এখন টিল (প্রাইমারি অ্যাকসেন্টের সাথে মিল)
  locationAction: {
    width: 34,
    height: 34,
    backgroundColor: "#167D8D",
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },

  locationActionText: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#FFFFFF",
  },

  section: {
    paddingHorizontal: 20,
    marginTop: 30,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#102A43",
  },

  sectionDescription: {
    fontSize: 13,
    color: "#627D98",
    marginTop: 6,
    marginBottom: 15,
  },

  serviceCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginBottom: 14,
    padding: 17,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E0E9E9",
    elevation: 3,
    shadowColor: "#102A43",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },

  // রং (border/background) এখন সার্ভিস অনুযায়ী ডাইনামিকভাবে বসে
  selectedCard: {
    borderWidth: 1.5,
  },

  serviceIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },

  serviceEmoji: {
    fontSize: 29,
  },

  serviceInfo: {
    flex: 1,
    marginLeft: 15,
  },

  serviceName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#102A43",
  },

  // পরিবর্তন: গাঢ় রং
  serviceDescription: {
    fontSize: 12,
    color: "#486581",
    marginTop: 5,
    lineHeight: 18,
  },

  serviceArrowBox: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: "#DDF1F0",
    justifyContent: "center",
    alignItems: "center",
  },

  serviceArrow: {
    fontSize: 25,
    color: "#167D8D",
    fontWeight: "bold",
  },

  noticeCard: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 15,
    backgroundColor: "#FFF5E5",
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "flex-start",
  },

  noticeIcon: {
    fontSize: 20,
  },

  noticeText: {
    flex: 1,
    marginLeft: 10,
  },

  noticeTitle: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#885C1C",
  },

  noticeDescription: {
    fontSize: 11,
    color: "#7A5A1E",
    lineHeight: 18,
    marginTop: 5,
  },

  footer: {
    textAlign: "center",
    color: "#627D98",
    fontSize: 11,
    marginTop: 25,
    marginBottom: 25,
  },
});
