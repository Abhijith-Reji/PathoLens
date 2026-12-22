namespace PathoLens.Data.Migrations
{
    using System;
    using System.Data.Entity.Migrations;
    
    public partial class UseDateTime2 : DbMigration
    {
        public override void Up()
        {
            AlterColumn("dbo.Annotations", "CreatedAt", c => c.DateTime(nullable: false, precision: 7, storeType: "datetime2"));
            AlterColumn("dbo.Slides", "UploadedAt", c => c.DateTime(nullable: false, precision: 7, storeType: "datetime2"));
            AlterColumn("dbo.Patients", "DateOfBirth", c => c.DateTime(precision: 7, storeType: "datetime2"));
            AlterColumn("dbo.Patients", "CreatedAt", c => c.DateTime(nullable: false, precision: 7, storeType: "datetime2"));
            AlterColumn("dbo.Users", "CreatedAt", c => c.DateTime(nullable: false, precision: 7, storeType: "datetime2"));
        }
        
        public override void Down()
        {
            AlterColumn("dbo.Users", "CreatedAt", c => c.DateTime(nullable: false));
            AlterColumn("dbo.Patients", "CreatedAt", c => c.DateTime(nullable: false));
            AlterColumn("dbo.Patients", "DateOfBirth", c => c.DateTime());
            AlterColumn("dbo.Slides", "UploadedAt", c => c.DateTime(nullable: false));
            AlterColumn("dbo.Annotations", "CreatedAt", c => c.DateTime(nullable: false));
        }
    }
}
