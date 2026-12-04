using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Pare.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddTimeZonesAndReminderSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ReminderDaysBefore",
                table: "users",
                type: "integer",
                nullable: false,
                // Existing accounts keep what the app did so far: 3 days before
                defaultValue: 3);

            migrationBuilder.AddColumn<int>(
                name: "ReminderHour",
                table: "users",
                type: "integer",
                nullable: false,
                defaultValue: 9);

            migrationBuilder.AddColumn<string>(
                name: "TimeZone",
                table: "users",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "LastReminderForDate",
                table: "subscriptions",
                type: "date",
                nullable: true);

            // The old daily job emailed at 10:00 UTC about payments 3 days ahead. If this runs after
            // that, today's emails are out already: record them, so the new hourly job, which knows
            // nothing of the old one, does not send them again on the day of the update.
            migrationBuilder.Sql("""
                UPDATE subscriptions
                SET "LastReminderForDate" = "NextBillingDate"
                WHERE "NextBillingDate" = (now() AT TIME ZONE 'UTC')::date + 3
                  AND extract(hour FROM now() AT TIME ZONE 'UTC') >= 10;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ReminderDaysBefore",
                table: "users");

            migrationBuilder.DropColumn(
                name: "ReminderHour",
                table: "users");

            migrationBuilder.DropColumn(
                name: "TimeZone",
                table: "users");

            migrationBuilder.DropColumn(
                name: "LastReminderForDate",
                table: "subscriptions");
        }
    }
}
