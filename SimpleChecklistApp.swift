import SwiftUI
import SwiftData

@main
struct SimpleChecklistApp: App {
    @Environment(\.scenePhase) private var scenePhase

    var sharedModelContainer: ModelContainer = {
        let schema = Schema([
            ChecklistItem.self,
        ])
        let modelConfiguration = ModelConfiguration(schema: schema, isStoredInMemoryOnly: false)

        do {
            return try ModelContainer(for: schema, configurations: [modelConfiguration])
        } catch {
            fatalError("Could not create ModelContainer: \(error)")
        }
    }()

    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .modelContainer(sharedModelContainer)
        .onChange(of: scenePhase) { oldPhase, newPhase in
            if newPhase == .active {
                checkForDailyReset()
            }
        }
    }

    @MainActor
    private func checkForDailyReset() {
        let lastResetDate = UserDefaults.standard.object(forKey: "lastResetDate") as? Date ?? Date.distantPast

        let calendar = Calendar.current
        if !calendar.isDateInToday(lastResetDate) {
            resetAllItems()
            pickNewThemeColor()
            UserDefaults.standard.set(Date(), forKey: "lastResetDate")
        }
    }

    @MainActor
    private func resetAllItems() {
        let context = sharedModelContainer.mainContext
        let fetchDescriptor = FetchDescriptor<ChecklistItem>()

        do {
            let items = try context.fetch(fetchDescriptor)
            for item in items {
                item.isCompleted = false
            }
            try context.save()
        } catch {
            print("Failed to reset items: \(error)")
        }
    }

    private func pickNewThemeColor() {
        // Pick a random index for the daily color theme
        let newIndex = Int.random(in: 0..<AppColors.dailyThemes.count)
        UserDefaults.standard.set(newIndex, forKey: "themeColorIndex")
    }
}
