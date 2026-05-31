import Foundation
import SwiftData

@Model
final class ChecklistItem {
    @Attribute(.unique) var id: UUID
    var title: String
    var isCompleted: Bool
    var orderIndex: Int
    var lastUpdated: Date

    init(title: String, orderIndex: Int) {
        self.id = UUID()
        self.title = title
        self.isCompleted = false
        self.orderIndex = orderIndex
        self.lastUpdated = Date()
    }
}
