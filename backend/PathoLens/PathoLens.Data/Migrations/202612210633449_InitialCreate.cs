namespace PathoLens.Data.Migrations
{
    using System;
    using System.Data.Entity.Migrations;
    
    public partial class InitialCreate : DbMigration
    {
        public override void Up()
        {
            CreateTable(
                "dbo.Annotations",
                c => new
                    {
                        Id = c.Int(nullable: false, identity: true),
                        SlideId = c.Int(nullable: false),
                        Type = c.String(nullable: false, maxLength: 50),
                        CoordinatesJson = c.String(nullable: false),
                        Label = c.String(maxLength: 200),
                        Color = c.String(maxLength: 20),
                        CreatedAt = c.DateTime(nullable: false),
                    })
                .PrimaryKey(t => t.Id)
                .ForeignKey("dbo.Slides", t => t.SlideId, cascadeDelete: true)
                .Index(t => t.SlideId);
            
            CreateTable(
                "dbo.Slides",
                c => new
                    {
                        Id = c.Int(nullable: false, identity: true),
                        PatientId = c.Int(nullable: false),
                        FileName = c.String(nullable: false, maxLength: 255),
                        FilePath = c.String(nullable: false, maxLength: 500),
                        Format = c.String(maxLength: 20),
                        Width = c.Long(nullable: false),
                        Height = c.Long(nullable: false),
                        UploadedAt = c.DateTime(nullable: false),
                    })
                .PrimaryKey(t => t.Id)
                .ForeignKey("dbo.Patients", t => t.PatientId, cascadeDelete: true)
                .Index(t => t.PatientId);
            
            CreateTable(
                "dbo.Patients",
                c => new
                    {
                        Id = c.Int(nullable: false, identity: true),
                        FullName = c.String(nullable: false, maxLength: 50),
                        DateOfBirth = c.DateTime(),
                        Gender = c.String(maxLength: 20),
                        CreatedAt = c.DateTime(nullable: false),
                    })
                .PrimaryKey(t => t.Id);
            
            CreateTable(
                "dbo.Users",
                c => new
                    {
                        Id = c.Int(nullable: false, identity: true),
                        Username = c.String(nullable: false, maxLength: 100),
                        PasswordHash = c.String(nullable: false, maxLength: 50),
                        CreatedAt = c.DateTime(nullable: false),
                    })
                .PrimaryKey(t => t.Id);
            
        }
        
        public override void Down()
        {
            DropForeignKey("dbo.Slides", "PatientId", "dbo.Patients");
            DropForeignKey("dbo.Annotations", "SlideId", "dbo.Slides");
            DropIndex("dbo.Slides", new[] { "PatientId" });
            DropIndex("dbo.Annotations", new[] { "SlideId" });
            DropTable("dbo.Users");
            DropTable("dbo.Patients");
            DropTable("dbo.Slides");
            DropTable("dbo.Annotations");
        }
    }
}
