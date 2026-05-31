import SwiftUI
import SwiftData

struct ContentView: View {
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \ChecklistItem.orderIndex) private var items: [ChecklistItem]

    @State private var editingItem: ChecklistItem?
    @State private var editTitle: String = ""
    @AppStorage("mainTitle") private var mainTitle: String = "Mishti Checklist"
    @State private var isEditingMainTitle = false
    @State private var showCelebration = false

    // Safety Backup
    @AppStorage("savedTaskTitles") private var savedTaskTitlesData: Data = Data()

    // Observed to refresh UI when theme changes
    @AppStorage("themeColorIndex") private var themeColorIndex: Int = 0

    let columns = [
        GridItem(.flexible(), spacing: 20),
        GridItem(.flexible(), spacing: 20),
        GridItem(.flexible(), spacing: 20)
    ]

    var body: some View {
        NavigationStack {
            ZStack {
                AppColors.background.ignoresSafeArea()

                GeometryReader { geometry in
                    let availableHeight = geometry.size.height
                    let headerHeight: CGFloat = 100 // Compact header
                    let verticalPadding: CGFloat = 10
                    let gridSpacing: CGFloat = 12

                    // 6 rows, 5 spaces between rows
                    let rowHeight = (availableHeight - headerHeight - verticalPadding - (gridSpacing * 5)) / 6

                    VStack(spacing: 0) {
                        // Header Area
                        VStack(spacing: 2) {
                            Button(action: { isEditingMainTitle = true }) {
                                Text(mainTitle)
                                    .font(.system(size: 32, weight: .bold, design: .rounded))
                                    .multilineTextAlignment(.center)
                                    .foregroundColor(AppColors.text)
                            }
                            .buttonStyle(.plain)

                            Text(encouragementMessage)
                                .font(.system(size: 16, weight: .medium, design: .rounded))
                                .foregroundColor(AppColors.text.opacity(0.6))
                                .multilineTextAlignment(.center)
                                .padding(.horizontal, 40)
                        }
                        .frame(height: headerHeight)

                        // Fixed Grid of 6 rows x 3 columns
                        VStack(spacing: gridSpacing) {
                            ForEach(0..<6, id: \.self) { rowIndex in
                                HStack(spacing: gridSpacing) {
                                    ForEach(0..<3, id: \.self) { columnIndex in
                                        let index = rowIndex * 3 + columnIndex
                                        if index < items.count {
                                            ChecklistCell(item: items[index], rowHeight: rowHeight) {
                                                toggleItem(items[index])
                                            } onEdit: {
                                                editTitle = items[index].title
                                                editingItem = items[index]
                                            }
                                        } else {
                                            Spacer()
                                                .frame(maxWidth: .infinity)
                                        }
                                    }
                                }
                            }
                        }
                        .padding(.horizontal, 25)
                        .padding(.bottom, verticalPadding)
                    }
                }

                if showCelebration {
                    Color.black.opacity(0.1)
                        .ignoresSafeArea()
                        .transition(.opacity)
                        .onTapGesture {
                            withAnimation { showCelebration = false }
                        }

                    VStack(spacing: 15) {
                        Text("🎉")
                            .font(.system(size: 80))
                        Text("All Done!")
                            .font(.system(size: 28, weight: .bold, design: .rounded))
                        Text("You've completed everything for today!")
                            .font(.system(size: 16, weight: .medium, design: .rounded))
                            .foregroundColor(.secondary)
                            .multilineTextAlignment(.center)
                    }
                    .padding(40)
                    .background(RoundedRectangle(cornerRadius: 35).fill(Color.white))
                    .shadow(color: .black.opacity(0.15), radius: 30)
                    .transition(.scale(scale: 0.8).combined(with: .opacity))
                    .zIndex(100)
                }
            }
            .navigationBarTitleDisplayMode(.inline)
            .onAppear {
                ensureEighteenItems()
            }
            .sheet(isPresented: $isEditingMainTitle) {
                NavigationStack {
                    Form {
                        Section("App Title") {
                            TextField("App Title", text: $mainTitle)
                                .font(.title2)
                        }

                        Section(header: Text("Safety & Backup")) {
                            Button("Save Current List as Backup") {
                                backupCurrentTitles()
                            }

                            Button("Restore from Backup") {
                                restoreFromBackup()
                            }
                            .foregroundColor(.orange)
                            .disabled(savedTaskTitlesData.isEmpty)
                        }
                    }
                    .navigationTitle("Settings")
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Done") { isEditingMainTitle = false }
                        }
                    }
                }
                .presentationDetents([.medium])
            }
            .sheet(item: $editingItem) { item in
                NavigationStack {
                    Form {
                        Section("Edit Task Name") {
                            TextField("Item Name", text: $editTitle)
                                .font(.title2)
                        }
                        Section {
                            Text("Note: Tasks can only be edited with a long-press on the main screen to prevent accidents!")
                                .font(.caption)
                                .foregroundColor(.secondary)
                        }
                    }
                    .navigationTitle("Edit Task")
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button("Cancel") { editingItem = nil }
                        }
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Save") {
                                item.title = editTitle
                                editingItem = nil
                            }
                        }
                    }
                }
                .presentationDetents([.medium])
            }
        }
    }

    private func ensureEighteenItems() {
        if items.count < 18 {
            let start = items.count
            for i in start..<18 {
                let newItem = ChecklistItem(title: "Task \(i + 1)", orderIndex: i)
                modelContext.insert(newItem)
            }
        }
    }

    private func toggleItem(_ item: ChecklistItem) {
        withAnimation(.spring(response: 0.3, dampingFraction: 0.6)) {
            item.isCompleted.toggle()
            item.lastUpdated = Date()
        }
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()

        if item.isCompleted {
            checkAllCompleted()
        }
    }

    private func checkAllCompleted() {
        let activeItems = items.filter { !$0.isPlaceholder }
        if !activeItems.isEmpty && activeItems.allSatisfy({ $0.isCompleted }) {
            withAnimation(.spring(response: 0.5, dampingFraction: 0.6)) {
                showCelebration = true
            }
            UIImpactFeedbackGenerator(style: .heavy).impactOccurred()

            DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) {
                withAnimation(.easeOut(duration: 0.5)) {
                    showCelebration = false
                }
            }
        }
    }

    private func backupCurrentTitles() {
        let titles = items.map { $0.title }
        if let data = try? JSONEncoder().encode(titles) {
            savedTaskTitlesData = data
        }
    }

    private func restoreFromBackup() {
        guard let titles = try? JSONDecoder().decode([String].self, from: savedTaskTitlesData) else { return }
        for (index, title) in titles.enumerated() {
            if index < items.count {
                items[index].title = title
            }
        }
    }

    private var encouragementMessage: String {
        let hour = Calendar.current.component(.hour, from: Date())
        switch hour {
        case 5..<12: return "Good morning! Let's finish a few tasks early! ☀️"
        case 12..<17: return "Good afternoon! Keep checking those items! 🚀"
        case 17..<21: return "Good evening! Let's try and finish everything! 🌙"
        default: return "Almost time for bed! Did we get everything done? 💤"
        }
    }
}

struct ChecklistCell: View {
    let item: ChecklistItem
    let rowHeight: CGFloat
    let onToggle: () -> Void
    let onEdit: () -> Void

    var body: some View {
        VStack(spacing: 0) {
            Button(action: onToggle) {
                ZStack {
                    Circle()
                        .fill(item.isCompleted ? AppColors.primary : (item.isPlaceholder ? Color.gray.opacity(0.1) : AppColors.primary.opacity(0.1)))
                        .frame(width: 38, height: 38)
                        .shadow(color: item.isCompleted ? AppColors.primary.opacity(0.1) : Color.clear, radius: 5)

                    Image(systemName: "checkmark")
                        .font(.system(size: 18, weight: .bold))
                        .foregroundColor(item.isCompleted ? .white : (item.isPlaceholder ? Color.clear : AppColors.primary.opacity(0.2)))
                }
            }
            .buttonStyle(.plain)
            .disabled(item.isPlaceholder)
            .padding(.top, 12)
            .padding(.bottom, 4)

            Text(item.title)
                .font(.system(size: 18, weight: item.isPlaceholder ? .medium : .semibold, design: .rounded))
                .multilineTextAlignment(.center)
                .foregroundColor(item.isPlaceholder ? AppColors.text.opacity(0.2) : AppColors.text)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .contentShape(Rectangle())
                .onLongPressGesture(minimumDuration: 0.8) {
                    UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
                    onEdit()
                }
        }
        .frame(maxWidth: .infinity)
        .frame(height: rowHeight)
        .background(
            RoundedRectangle(cornerRadius: 25, style: .continuous)
                .fill(item.isPlaceholder ? Color.gray.opacity(0.02) : Color.white)
                .shadow(color: item.isPlaceholder ? Color.clear : Color.black.opacity(0.05), radius: 8, y: 4)
        )
        .overlay(
            RoundedRectangle(cornerRadius: 25, style: .continuous)
                .stroke(item.isPlaceholder ? Color.gray.opacity(0.1) : (item.isCompleted ? AppColors.primary.opacity(0.4) : Color.clear),
                        style: StrokeStyle(lineWidth: 3, dash: item.isPlaceholder ? [5] : []))
        )
        .opacity(item.isPlaceholder ? 0.7 : 1.0)
    }
}
